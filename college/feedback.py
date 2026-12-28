import hashlib
import json
import secrets
from smtplib import SMTPException

from django import forms
from django.conf import settings
from django.core.cache import cache
from django.core.mail import EmailMessage
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.utils import timezone
from django.views.decorators.http import require_GET, require_POST
from django.views.decorators.debug import sensitive_post_parameters

from .models import Contacts, SiteBlock
from .security import limited


TOPICS = {"admission": "Поступление", "study": "Учёба", "documents": "Документы", "other": "Другое"}


class FeedbackForm(forms.Form):
    name = forms.CharField(max_length=100)
    email = forms.EmailField(max_length=254)
    topic = forms.ChoiceField(choices=list(TOPICS.items()))
    message = forms.CharField(max_length=3000)
    consent = forms.ChoiceField(choices=[("yes", "Согласен")])


def policy_version():
    blocks = list(SiteBlock.objects.filter(key__in=["consent", "privacy"], published=True)
                  .values_list("key", "title", "title_tt", "body", "body_tt"))
    contact = Contacts.objects.values_list("address", "address_tt", "email").first()
    if not contact or {row[0] for row in blocks} != {"consent", "privacy"}:
        return None
    return hashlib.sha256(json.dumps([blocks, contact]).encode()).hexdigest()


@require_GET
def challenge(request):
    if limited(request, "challenge", 40, 300):
        return JsonResponse({"error": "limit"}, status=429)
    a, b = secrets.randbelow(15) + 2, secrets.randbelow(9) + 1
    nonce = secrets.token_urlsafe(24)
    version = policy_version()
    if not version:
        return JsonResponse({"error": "unavailable"}, status=503)
    cache.set("captcha:" + nonce, (str(a + b), version), 300)
    return JsonResponse({"csrf": get_token(request), "nonce": nonce, "question": f"{a} + {b}"})


@sensitive_post_parameters()
@require_POST
def feedback(request):
    if limited(request, "feedback", 6, 300):
        return JsonResponse({"error": "limit"}, status=429)
    if request.content_type != "application/x-www-form-urlencoded":
        return JsonResponse({"error": "format"}, status=415)
    form = FeedbackForm(request.POST)
    if not form.is_valid():
        return JsonResponse({"error": "fields", "fields": list(form.errors)}, status=400)
    nonce = request.POST.get("nonce", "")
    key = "captcha:" + nonce
    expected = cache.get(key) if len(nonce) == 32 else None
    if not expected or not cache.delete(key) or expected[0] != request.POST.get("answer", "").strip():
        return JsonResponse({"error": "captcha"}, status=400)
    if expected[1] != policy_version():
        return JsonResponse({"error": "changed"}, status=409)
    data = form.cleaned_data
    recipient = Contacts.objects.first()
    if not recipient:
        return JsonResponse({"error": "mail"}, status=503)
    letter = EmailMessage(
        subject="НЧМК · " + TOPICS[data["topic"]],
        body=(f"Отправитель: {data['name']} <{data['email']}>\n"
              f"Согласие на обработку данных: /consent/ и /privacy/, {timezone.now().isoformat()}\n"
              f"Редакция: {expected[1]}\n\n"
              + data["message"]),
        to=[recipient.recipient], reply_to=[data["email"]],
    )
    try:
        sent = letter.send()
    except (OSError, SMTPException, ValueError):
        sent = 0
    if sent != 1:
        return JsonResponse({"error": "mail"}, status=503)
    return JsonResponse({"preview": settings.EMAIL_BACKEND.endswith(".dummy.EmailBackend")})
