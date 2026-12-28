from concurrent.futures import ThreadPoolExecutor, as_completed
from http.client import HTTPException
from tempfile import TemporaryFile
from urllib.parse import unquote, urldefrag
from urllib.request import HTTPRedirectHandler, build_opener

from django.core.exceptions import ValidationError
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError

from college.attachments import Attachment, extension
from college.models import Page
from .import_pdfs import SOURCE

LIMIT = 64 * 1024**2


def allowed(url):
    if not url.startswith(SOURCE) or "?" in url:
        return False
    path = unquote(url[len(SOURCE):])
    return ("\\" not in path and "%" not in path and
            all(part not in ("", ".", "..") for part in path.split("/")) and
            extension(path) in ("pdf", "docx", "xlsx"))


class SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed(newurl):
            raise ValueError("Недопустимый адрес перенаправления")
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def fetch(url):
    temp = TemporaryFile()
    try:
        with build_opener(SafeRedirect()).open(url, timeout=15) as response:
            length = response.getheader("Content-Length")
            if response.status != 200 or (length and int(length) > LIMIT):
                raise ValueError("Недопустимый ответ сервера")
            while chunk := response.read(256 * 1024):
                if temp.tell() + len(chunk) > LIMIT:
                    raise ValueError("Превышен размер файла")
                temp.write(chunk)
            if length and int(length) != temp.tell():
                raise ValueError("Неполный файл")
        temp.seek(0)
        return temp
    except Exception:
        temp.close()
        raise


class Command(BaseCommand):
    help = "Скопировать PDF, DOCX и XLSX из опубликованных материалов колледжа"

    def handle(self, **options):
        queue = {}
        for page in Page.objects.filter(published=True):
            titles = set(page.attachments.values_list("title", flat=True))
            for position, link in enumerate(page.links):
                url = urldefrag(link["href"]).url
                if not allowed(url) or link["label"] in titles:
                    continue
                titles.add(link["label"])
                queue.setdefault(url, []).append(Attachment(
                    page=page, position=position, title=link["label"], title_tt=link["label_tt"],
                ))
        count = failures = 0
        with ThreadPoolExecutor(max_workers=3) as pool:
            tasks = {pool.submit(fetch, url): url for url in queue}
            for task in as_completed(tasks):
                url = tasks[task]
                try:
                    with task.result() as temp:
                        for item in queue[url]:
                            temp.seek(0)
                            item.file = File(temp, name="material." + extension(url))
                            item.full_clean()
                            item.save()
                            count += 1
                except (OSError, ValueError, HTTPException, ValidationError) as error:
                    failures += 1
                    self.stderr.write(f"{url}: {error}")
        self.stdout.write(f"Добавлено вложений: {count}")
        if failures:
            raise CommandError(f"Файлов не загружено: {failures}")
