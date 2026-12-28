"""Загружаемые материалы страниц. Файлы выдаются только через проверку публикации."""
from pathlib import Path
from uuid import uuid4
from zipfile import BadZipFile, ZipFile, ZIP_DEFLATED, ZIP_STORED
from zlib import error as CompressionError

from django import forms
from django.contrib import admin
from django.core.exceptions import ValidationError
from django.db import models
from django.http import FileResponse, Http404
from django.shortcuts import get_object_or_404
from django.utils.html import format_html
from django.views.decorators.http import require_safe
from PIL import Image

from .models import Item


OFFICE = {"docx": "word/document.xml", "xlsx": "xl/workbook.xml"}
IMAGES = {"jpg": "JPEG", "jpeg": "JPEG", "png": "PNG", "webp": "WEBP", "gif": "GIF",
          "tif": "TIFF", "tiff": "TIFF", "psd": "PSD"}
ALLOWED = {*OFFICE, *IMAGES, "pdf", "mp4"}
HELP = "DOCX, XLSX, PDF, JPEG, PNG, GIF, WebP, TIFF, PSD до 64 МБ, MP4 до 256 МБ."


def extension(name):
    return Path(name).suffix.lower().lstrip(".")


def attachment_path(instance, filename):
    return f"attachments/{uuid4().hex}.{extension(filename)}"


def office_matches(file, ext):
    # Читаем только небольшой манифест, без распаковки архива на диск.
    with ZipFile(file) as package:
        entries = package.infolist()
        names = {entry.filename for entry in entries}
        if (len(entries) > 4000 or len(names) != len(entries)
                or not {"[Content_Types].xml", "_rels/.rels", OFFICE[ext]} <= names
                or sum(entry.file_size for entry in entries) > 256 * 1024**2
                or any(entry.flag_bits & 1 or entry.compress_type not in (ZIP_STORED, ZIP_DEFLATED)
                       or entry.filename.lower().endswith("vbaproject.bin") for entry in entries)):
            return False
        manifest = package.getinfo("[Content_Types].xml")
        if manifest.file_size > 1024**2:
            return False
        types = package.read(manifest).lower()
        return OFFICE[ext].encode() in types and b"macroenabled" not in types


def mp4_matches(file):
    # Не загружаем видеопоток в память. Ищем обязательные блоки контейнера.
    offset = 0
    boxes = set()
    for _ in range(4096):
        if offset == file.size:
            return {b"ftyp", b"moov", b"mdat"} <= boxes
        file.seek(offset)
        header = file.read(16)
        size = int.from_bytes(header[:4], "big")
        kind = header[4:8]
        if offset == 0 and kind != b"ftyp":
            return False
        if size == 1:
            size = int.from_bytes(header[8:16], "big")
            if size < 16:
                return False
        elif size == 0:
            size = file.size - offset
        if size < 8 or offset + size > file.size:
            return False
        if size > 8:
            boxes.add(kind)
        offset += size
    return False


def validate_attachment(file):
    ext = extension(file.name)
    if ext not in ALLOWED:
        raise ValidationError("Недопустимый формат. " + HELP)
    if not 0 < file.size <= (256 if ext == "mp4" else 64) * 1024**2:
        raise ValidationError("Недопустимый размер файла. " + HELP)
    try:
        file.seek(0)
        if ext in OFFICE:
            valid = office_matches(file, ext)
        elif ext == "mp4":
            valid = mp4_matches(file)
        elif ext == "pdf":
            valid = file.read(5) == b"%PDF-"
        else:
            with Image.open(file, formats=[IMAGES[ext]]) as image:
                valid = image.width * image.height <= 40_000_000
                if valid:
                    image.verify()
    except (OSError, ValueError, SyntaxError, EOFError, BadZipFile, CompressionError,
            Image.DecompressionBombError, NotImplementedError):
        valid = False
    finally:
        file.seek(0)
    if not valid:
        raise ValidationError("Проверьте содержимое и расширение файла. Макросы не поддерживаются.")


class Attachment(Item):
    page = models.ForeignKey("college.Page", on_delete=models.CASCADE, related_name="attachments")
    file = models.FileField("Файл", upload_to=attachment_path, help_text=HELP)

    @property
    def url(self):
        return f"/attachments/{self.pk}/"

    def clean(self):
        if self.file and not self.file._committed:
            try:
                validate_attachment(self.file)
            except ValidationError as error:
                raise ValidationError({"file": error}) from error

    class Meta(Item.Meta):
        verbose_name = "вложение"
        verbose_name_plural = "вложения страницы"


class AttachmentInline(admin.StackedInline):
    model = Attachment
    extra = 0
    fields = [("title", "title_tt"), ("position", "published"), "download", "file"]
    readonly_fields = ["download"]
    formfield_overrides = {models.FileField: {"widget": forms.FileInput}}

    @admin.display(description="Текущий файл")
    def download(self, obj):
        if obj.pk and obj.file:
            return format_html('<a href="{}">Скачать ({})</a>', obj.url, extension(obj.file.name).upper())
        return "—"


def attachment_rows(page):
    rows = []
    for item in page.attachments.all():
        if not item.published or not item.file or extension(item.file.name) not in ALLOWED:
            continue
        try:
            size = item.file.size
        except FileNotFoundError:
            continue
        rows.append({"id": item.pk, "title": item.title, "title_tt": item.title_tt,
                     "url": item.url, "extension": extension(item.file.name), "size": size})
    return rows


@require_safe
def attachment_file(request, pk):
    items = Attachment.objects.all()
    if not (request.user.is_staff and request.user.has_perm("college.view_attachment")
            and request.user.has_perm("college.view_page")):
        items = items.filter(published=True, page__published=True)
    item = get_object_or_404(items, pk=pk)
    if not item.file or extension(item.file.name) not in ALLOWED:
        raise Http404
    try:
        stream = item.file.open("rb")
    except FileNotFoundError as error:
        raise Http404 from error
    # Никакого активного содержимого на домене сайта, включая загруженные PDF.
    name = f"material-{item.pk}.{extension(item.file.name)}"
    return FileResponse(stream, as_attachment=True, filename=name, content_type="application/octet-stream")
