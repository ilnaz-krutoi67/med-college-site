import json
from pathlib import Path
from tempfile import TemporaryFile
from urllib.request import HTTPRedirectHandler, build_opener

from django.conf import settings
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError

from college.models import Document

SOURCE = "https://www.nabmedkoll.ru/images/stories/"


class CollegeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not newurl.startswith(SOURCE):
            raise CommandError("Перенаправление за пределы источника PDF")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


class Command(BaseCommand):
    help = "Загрузить исходные PDF колледжа для локального скачивания"

    def handle(self, **options):
        source = settings.BASE_DIR / "public" / "data.json"
        urls = [row["url"] for row in json.loads(source.read_text(encoding="utf-8"))["documents"]]
        for doc in Document.objects.filter(url__in=urls):
            if doc.file and doc.file.storage.exists(doc.file.name):
                continue
            if not doc.url.startswith(SOURCE):
                raise CommandError("Неизвестный источник")
            self.stdout.write(doc.title)
            with build_opener(CollegeRedirect()).open(doc.url, timeout=45) as response, TemporaryFile() as temp:
                while chunk := response.read(1024 * 256):
                    if temp.tell() + len(chunk) > 64 * 1024 * 1024:
                        raise CommandError("Размер PDF превышает 64 МБ")
                    temp.write(chunk)
                temp.seek(0)
                if temp.read(5) != b"%PDF-":
                    raise CommandError(f"Вместо PDF получен другой формат — {doc.url}")
                temp.seek(0)
                doc.file.save(Path(doc.url).name, File(temp), save=False)
                doc.save(update_fields=["file"])
