from ipaddress import ip_address

from django.conf import settings
from django.core.cache import cache
from django.http import HttpResponse, JsonResponse
from django.utils.crypto import salted_hmac

# React Bits и Motion устанавливают стили анимаций через атрибуты элементов.
POLICY = (
    "default-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; "
    "script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; "
    "font-src 'self'; connect-src 'self'; form-action 'self'; frame-src 'none'"
)


def limited(request, name, maximum, seconds):
    address = request.META.get("REMOTE_ADDR", "")
    digest = salted_hmac(name, address, algorithm="sha256").hexdigest()
    key = f"limit:{name}:{digest}"
    if cache.add(key, 1, seconds):
        return False
    try:
        return cache.incr(key) > maximum
    except ValueError:  # окно истекло между add и incr
        return False


def protect(get_response):
    def middleware(request):
        prefix = "/" + settings.ADMIN_PATH
        path = request.path_info
        editor = bool(settings.ADMIN_PATH) and (path == prefix or path.startswith(prefix + "/"))
        try:
            allowed = editor and str(ip_address(request.META.get("REMOTE_ADDR", ""))) in settings.ADMIN_IPS
        except ValueError:
            allowed = False
        if editor and not allowed:
            response = HttpResponse(status=404)
        elif (editor and path == prefix + "/login/" and request.method == "POST"
                and limited(request, "admin", 12, 300)):
            response = HttpResponse("Слишком много попыток. Повторите через пять минут.", status=429)
            response["Retry-After"] = "300"
        elif request.path == "/api/feedback/" and request.method == "POST" and (
            not request.META.get("CONTENT_LENGTH", "").isdigit()
            or int(request.META["CONTENT_LENGTH"]) > 24 * 1024
        ):
            response = JsonResponse({"error": "size"}, status=413)
        else:
            response = get_response(request)
        response.setdefault("Content-Security-Policy", POLICY)
        response.setdefault("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()")
        if editor:
            response["X-Robots-Tag"] = "noindex, nofollow, noarchive"
            response["Referrer-Policy"] = "same-origin"
        if editor or path.startswith(("/api/", "/media/", "/attachments/", "/documents/")) or path == "/data.json":
            response["Cache-Control"] = "private, no-store"
        return response

    return middleware
