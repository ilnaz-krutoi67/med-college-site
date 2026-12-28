from io import BytesIO
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from django.urls import reverse
from PIL import Image

from .attachments import Attachment, validate_attachment
from .models import Page


def package(part, macro=False):
    buffer = BytesIO()
    with ZipFile(buffer, "w") as archive:
        archive.writestr("[Content_Types].xml", f'<Types><Override PartName="/{part}"/></Types>')
        archive.writestr("_rels/.rels", "<Relationships/>")
        archive.writestr(part, "<root/>")
        if macro:
            archive.writestr("word/vbaProject.bin", b"")
    return buffer.getvalue()


class AttachmentTests(TestCase):
    def setUp(self):
        self.enterContext(self.settings(MEDIA_ROOT=self.enterContext(TemporaryDirectory())))
        self.page = Page.objects.first()
        self.item = Attachment(page=self.page, title="План", title_tt="План",
                               file=SimpleUploadedFile("План.docx", package("word/document.xml")))

    def rows(self):
        pages = self.client.get("/data.json").json()["pages"]
        return next(p["attachments"] for p in pages if p["id"] == self.page.pk)

    def test_file_round_trip(self):
        self.item.full_clean()
        self.item.save()
        row, = self.rows()
        self.assertEqual(row["extension"], "docx")
        response = self.client.get(row["url"])
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/octet-stream")
        self.assertTrue(response["Content-Disposition"].startswith("attachment;"))
        self.assertEqual(response["X-Content-Type-Options"], "nosniff")
        self.assertEqual(len(b"".join(response.streaming_content)), row["size"])
        self.assertEqual(self.client.get(self.item.file.url).status_code, 404)
        self.item.file.storage.delete(self.item.file.name)
        self.assertFalse(self.rows())
        self.assertEqual(self.client.get(row["url"]).status_code, 404)

    def test_draft_files_and_pages_hidden(self):
        self.item.published = False
        self.item.save()
        self.assertFalse(self.rows())
        self.assertEqual(self.client.get(self.item.url).status_code, 404)
        self.item.published = True
        self.item.save()
        self.page.published = False
        self.page.save()
        self.assertEqual(self.client.get(self.item.url).status_code, 404)
        self.client.force_login(get_user_model().objects.create_superuser(username="editor"))
        response = self.client.head(self.item.url)
        response.close()
        self.assertEqual(response.status_code, 200)

    def test_rejects_bad_uploads_in_editor(self):
        for name, data in [
            ("note.html", b"<p>text</p>"), ("x.jpg", b"text"), ("x.pdf", b"text"),
            ("x.mp4", b"0000ftyp"), ("x.docx", b"text"),
            ("x.xlsx", package("word/document.xml")),
            ("x.docx", package("word/document.xml", macro=True)),
        ]:
            with self.subTest(name=name):
                self.item.file = SimpleUploadedFile(name, data)
                with self.assertRaises(ValidationError) as error:
                    self.item.full_clean()
                self.assertIn("file", error.exception.message_dict)
        upload = SimpleUploadedFile("large.pdf", b"%PDF-")
        upload.size = 64 * 1024**2 + 1
        with self.assertRaises(ValidationError):
            validate_attachment(upload)

    def test_media_and_excel_can_be_saved_after_validation(self):
        image = BytesIO()
        Image.new("RGB", (4, 4)).save(image, format="PNG")
        video = b"".join((12).to_bytes(4, "big") + kind + b"isom" for kind in (b"ftyp", b"moov", b"mdat"))
        for name, data in [("book.xlsx", package("xl/workbook.xml")), ("video.mp4", video),
                           ("photo.PNG", image.getvalue()), ("guide.pdf", b"%PDF-1.7")]:
            with self.subTest(name=name):
                self.item.file = SimpleUploadedFile(name, data)
                self.item.full_clean()
                self.item.save()
                self.assertEqual(b"".join(self.client.get(self.item.url).streaming_content), data)

    def test_admin_links_use_checked_route(self):
        self.item.save()
        self.client.force_login(get_user_model().objects.create_superuser(username="editor"))
        response = self.client.get(reverse("admin:college_page_change", args=[self.page.pk]))
        self.assertContains(response, 'name="attachments-0-file"')
        self.assertContains(response, self.item.url)
        self.assertNotContains(response, self.item.file.url)

    def test_staff_upload_through_page_editor(self):
        self.client.force_login(get_user_model().objects.create_superuser(username="editor"))
        url = reverse("admin:college_page_change", args=[self.page.pk])
        fields = {key: getattr(self.page, key) for key in
                  ("section", "slug", "title", "title_tt", "body", "body_tt", "position")}
        fields.update({
            "published": "on", "in_menu": "on", "links": "[]", "_save": "1",
            "attachments-INITIAL_FORMS": "0", "attachments-TOTAL_FORMS": "1",
            "attachments-0-title": "План", "attachments-0-title_tt": "План",
            "attachments-0-position": "1", "attachments-0-published": "on",
            "attachments-0-file": SimpleUploadedFile("План.docx", b"text"),
        })
        self.assertContains(self.client.post(url, fields), "Проверьте содержимое")
        self.assertFalse(self.rows())
        fields["attachments-0-file"] = SimpleUploadedFile("План.docx", package("word/document.xml"))
        self.assertEqual(self.client.post(url, fields).status_code, 302)
        self.assertEqual(self.rows()[0]["title"], "План")
