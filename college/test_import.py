from io import BytesIO, StringIO
from tempfile import TemporaryDirectory
from unittest.mock import patch

from django.core.management import call_command, CommandError
from django.test import TestCase

from .management.commands.import_materials import LIMIT, SOURCE, SafeRedirect, allowed, fetch
from .models import Page


class ImportTests(TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.enterContext(self.settings(MEDIA_ROOT=directory.name))
        Page.objects.update(published=False)
        self.page = Page.objects.first()
        self.page.links = [dict(href=SOURCE+"doc.pdf", label="Документ", label_tt="Документ")]
        self.page.published = True
        self.page.save()

    def test_allowed(self):
        for path in ("../secret.pdf", "%2e%2e/test.xlsx", "macro.doc", "table.xls", "a.pdf?url=other"):
            self.assertFalse(allowed(SOURCE + path))
        with self.assertRaises(ValueError):
            SafeRedirect().redirect_request(None, None, 301, None, None, "https://example.org/a.pdf")

    @patch("college.management.commands.import_materials.build_opener")
    def test_incomplete_or_large_file(self, opener):
        response = opener.return_value.open.return_value.__enter__.return_value
        response.status = 200
        response.getheader.return_value = str(LIMIT + 1)
        with self.assertRaises(ValueError):
            fetch(SOURCE + "doc.pdf")
        response.read.assert_not_called()
        response.getheader.return_value = "100"
        response.read.side_effect = [b"%PDF-truncated", b""]
        with self.assertRaises(ValueError):
            fetch(SOURCE + "doc.pdf")

    @patch("college.management.commands.import_materials.fetch")
    def test_one_copy(self, fetch):
        fetch.return_value = BytesIO(b"%PDF-1.6\n%%EOF")
        for _ in range(2):
            call_command("import_materials", stdout=StringIO())
        self.assertEqual(fetch.call_count, 1)
        self.assertEqual(self.page.attachments.count(), 1)
        self.page.refresh_from_db()
        self.assertEqual(len(self.page.links), 1)

    @patch("college.management.commands.import_materials.fetch")
    def test_invalid_content(self, fetch):
        fetch.return_value = BytesIO(b"<html>Error</html>")
        with self.assertRaises(CommandError):
            call_command("import_materials", stderr=StringIO(), stdout=StringIO())
        self.assertFalse(self.page.attachments.exists())
