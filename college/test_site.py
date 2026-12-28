from urllib.parse import urlencode

from django.core import mail
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management.base import CommandError
from django.test import Client, TestCase, override_settings

from .management.commands.import_pdfs import CollegeRedirect
from .models import Contacts, Document, Page, SiteBlock


class DocumentSafetyTests(TestCase):
    def test_import_rejects_external_redirect(self):
        with self.assertRaises(CommandError):
            CollegeRedirect().redirect_request(None, None, 302, "", {}, "https://example.org/file.pdf")

    def test_rejects_wrong_content_and_oversize(self):
        document = Document.objects.first()
        document.file = SimpleUploadedFile("file.pdf", b"not a PDF")
        with self.assertRaises(ValidationError):
            document.clean()
        upload = SimpleUploadedFile("file.pdf", b"%PDF-1.7")
        upload.size = 64 * 1024 * 1024 + 1
        document.file = upload
        with self.assertRaises(ValidationError):
            document.clean()


class CatalogTests(TestCase):
    def test_public_catalog(self):
        response = self.client.get("/data.json")
        data = response.json()
        self.assertNotIn("recipient", data["contacts"])
        expected = set(range(1, 70)) - {1, 5, 55, 56, 69}
        self.assertTrue(expected.issubset({p["id"] for p in data["pages"]}))
        self.assertTrue({"management", "teachers", "international", "catering"}.issubset(
            {p["slug"] for p in data["pages"] if p["section"] == "sveden"}))
        self.assertIn("no-store", response.headers["Cache-Control"])
        self.assertIn("frame-ancestors 'none'", response.headers["Content-Security-Policy"])
        for page in Page.objects.all():
            page.full_clean()
            self.assertTrue(page.body.strip() and page.body_tt.strip())

    def test_unpublished_page_is_private(self):
        page = Page.objects.first()
        page.published = False
        page.save()
        self.assertEqual(self.client.get(f"/{page.section}/{page.slug}/").status_code, 404)
        self.assertNotIn(page.pk, [p["id"] for p in self.client.get("/data.json").json()["pages"]])


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
class FeedbackTests(TestCase):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.client = Client(enforce_csrf_checks=True)
        response = self.client.get("/api/challenge/")
        self.assertTrue(response.cookies["csrftoken"]["httponly"])
        challenge = response.json()
        self.token = challenge["csrf"]
        self.fields = dict(name="Тест", email="test@example.org", message="Вопрос", topic="study",
                           consent="yes", nonce=challenge["nonce"],
                           answer=sum(map(int, challenge["question"].split(" + "))))

    def submit(self, **changes):
        return self.client.post("/api/feedback/", urlencode({**self.fields, **changes}),
                                content_type="application/x-www-form-urlencoded",
                                HTTP_X_CSRFTOKEN=self.token)

    def test_separate_consent_and_no_replay(self):
        self.assertEqual(self.submit(consent="").status_code, 400)
        self.assertFalse(mail.outbox)
        self.assertEqual(self.submit().status_code, 200)
        self.assertEqual(self.submit().json()["error"], "captcha")
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, [Contacts.objects.first().recipient])
        self.assertEqual(mail.outbox[0].reply_to, [self.fields["email"]])

    def test_wrong_answer_invalidates_challenge(self):
        self.assertEqual(self.submit(answer="0").status_code, 400)
        self.assertEqual(self.submit().status_code, 400)
        self.assertFalse(mail.outbox)

    def test_editing_policy_requires_fresh_consent(self):
        SiteBlock.objects.filter(key="consent").update(body="Обновлено")
        self.assertEqual(self.submit().status_code, 409)
        self.assertFalse(mail.outbox)
        SiteBlock.objects.filter(key="consent").update(published=False)
        self.assertEqual(self.client.get("/api/challenge/").status_code, 503)

    def test_csrf(self):
        self.token = ""
        self.assertEqual(self.submit().status_code, 403)
        self.assertFalse(mail.outbox)

    def test_limit(self):
        for _ in range(6):
            self.assertEqual(self.submit(topic="").status_code, 400)
        self.assertEqual(self.submit().status_code, 429)
        self.assertFalse(mail.outbox)
