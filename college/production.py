"""Настройки приложения на HTTPS. Обязательные параметры передаёт сервер."""
import os
import re
from ipaddress import ip_address

from django.core.exceptions import ImproperlyConfigured

from .settings import *  # noqa: F403

DEBUG = False
LOCAL_PREVIEW = False
ADMIN_PATH = os.environ.get("DJANGO_ADMIN_PATH", "").strip()
try:
    ADMIN_IPS = tuple(str(ip_address(ip.strip())) for ip in
                      os.environ.get("DJANGO_ADMIN_IPS", "").split(",") if ip.strip())
except ValueError as exc:
    raise ImproperlyConfigured("Проверьте DJANGO_ADMIN_IPS.") from exc
if ADMIN_PATH and not re.fullmatch(r"[a-z0-9][a-z0-9_-]{19,79}", ADMIN_PATH):
    raise ImproperlyConfigured("DJANGO_ADMIN_PATH должен содержать 20–80 символов a-z, 0-9, _ или -.")
if bool(ADMIN_PATH) != bool(ADMIN_IPS):
    raise ImproperlyConfigured("Для доступа сотрудников задайте DJANGO_ADMIN_PATH и DJANGO_ADMIN_IPS вместе.")
SESSION_COOKIE_AGE = 3600
SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "")
ALLOWED_HOSTS = [s.strip() for s in os.environ.get("DJANGO_ALLOWED_HOSTS", "").split(",") if s.strip()]
if len(SECRET_KEY) < 50 or len(set(SECRET_KEY)) < 5 or SECRET_KEY.startswith("django-insecure-"):
    raise ImproperlyConfigured("Задайте уникальный DJANGO_SECRET_KEY длиной от 50 символов.")
if not ALLOWED_HOSTS or "*" in ALLOWED_HOSTS:
    raise ImproperlyConfigured("Укажите домены сайта в DJANGO_ALLOWED_HOSTS.")

SECURE_SSL_REDIRECT = True
SECURE_HSTS_SECONDS = 31536000
SECURE_HSTS_INCLUDE_SUBDOMAINS = False
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True

CACHES = {"default": {
    "BACKEND": "django.core.cache.backends.db.DatabaseCache",
    "LOCATION": "college_cache",
    "OPTIONS": {"MAX_ENTRIES": 10000},
}}
EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
EMAIL_HOST = os.environ.get("SMTP_HOST", "")
EMAIL_PORT = int(os.environ.get("SMTP_PORT", "587"))
EMAIL_USE_SSL = EMAIL_PORT == 465
EMAIL_USE_TLS = not EMAIL_USE_SSL
EMAIL_HOST_USER = os.environ.get("SMTP_USER", "")
EMAIL_HOST_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
DEFAULT_FROM_EMAIL = os.environ.get("SMTP_FROM", "")
if not EMAIL_HOST or not DEFAULT_FROM_EMAIL:
    raise ImproperlyConfigured("Для обратной связи укажите SMTP_HOST и SMTP_FROM.")
if bool(EMAIL_HOST_USER) != bool(EMAIL_HOST_PASSWORD):
    raise ImproperlyConfigured("Укажите оба параметра SMTP_USER и SMTP_PASSWORD.")
