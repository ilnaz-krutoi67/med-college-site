from django.core.cache import cache
from django.test import TestCase
from django.urls import reverse


class EditorAccessTests(TestCase):
    def test_hidden_and_denied(self):
        for path in ["/admin/", "/admin/login/", "/admin"]:
            self.assertEqual(self.client.get(path).status_code, 404)
        for path in [reverse("admin:index").rstrip("/"), reverse("admin:index"),
                     reverse("admin:login"), reverse("admin:college_page_changelist")]:
            response = self.client.get(path, REMOTE_ADDR="192.0.2.4", HTTP_X_FORWARDED_FOR="127.0.0.1")
            self.assertEqual(response.status_code, 404)
            self.assertNotIn("Location", response)
        self.assertEqual(self.client.get("/data.json", REMOTE_ADDR="192.0.2.4").status_code, 200)

    def test_allowed_ip_still_needs_login(self):
        self.assertEqual(self.client.get(reverse("admin:index")).status_code, 302)
        response = self.client.get(reverse("admin:login"))
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response["Cache-Control"])
        self.assertIn("noindex", response["X-Robots-Tag"])
        with self.settings(ADMIN_IPS=()):
            self.assertEqual(self.client.get(reverse("admin:login")).status_code, 404)

    def test_login_limit(self):
        self.addCleanup(cache.clear)
        login = reverse("admin:login")
        for _ in range(12):
            self.assertEqual(self.client.post(login).status_code, 200)
        self.assertEqual(self.client.post(login).status_code, 429)
