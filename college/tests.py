from tempfile import TemporaryDirectory

from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from .models import Document, Publication


class PublicContentTests(TestCase):
    def setUp(self):
        media = TemporaryDirectory()
        self.addCleanup(media.cleanup)
        self.enterContext(self.settings(MEDIA_ROOT=media.name))
        self.doc = Document.objects.first()
        self.doc.file = SimpleUploadedFile("test.pdf", b"%PDF-1.7\n%%EOF")
        self.doc.save()

    def test_published_documents_open_inline_and_download(self):
        row = self.client.get("/data.json").json()["documents"][0]
        for url, mode in [(row["url"], "inline"), (row["download"], "attachment")]:
            with self.subTest(mode=mode):
                response = self.client.get(url)
                self.assertEqual(response.status_code, 200)
                self.assertTrue(response.headers["Content-Disposition"].startswith(mode))
                self.assertEqual(response.headers["Content-Type"], "application/pdf")
                self.assertEqual(len(b"".join(response.streaming_content)), row["size"])

    def test_unpublishing_removes_both_links(self):
        row = self.client.get("/data.json").json()["documents"][0]
        self.doc.published = False
        self.doc.save()
        self.assertNotIn(row, self.client.get("/data.json").json()["documents"])
        for url in [row["url"], row["download"]]:
            self.assertEqual(self.client.get(url).status_code, 404)

    def test_missing_pdf_falls_back_to_source_without_breaking_home(self):
        row = self.client.get("/data.json").json()["documents"][0]
        self.doc.file.storage.delete(self.doc.file.name)
        content = self.client.get("/data.json").json()
        self.assertTrue(content["publications"])
        self.assertEqual(content["documents"][0]["url"], self.doc.url)
        for link in ("url", "download"):
            self.assertRedirects(self.client.get(row[link]), self.doc.url, fetch_redirect_response=False)
        self.doc.url = ""
        self.doc.save()
        self.assertEqual(self.client.get(row["download"]).status_code, 404)
        self.assertNotIn(self.doc.title, str(self.client.get("/data.json").json()))

    def test_editor_changes_reach_both_languages(self):
        slide = Publication.objects.filter(kind="slide").first()
        slide.title = "Начало занятий"
        slide.title_tt = "Дәресләр башлану"
        slide.save()
        published = self.client.get("/data.json").json()["publications"][0]
        self.assertEqual((published["title"], published["title_tt"]), (slide.title, slide.title_tt))
