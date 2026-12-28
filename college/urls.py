import mimetypes

from django.conf import settings
from django.contrib import admin
from django.http import FileResponse, Http404, JsonResponse
from django.shortcuts import get_object_or_404, redirect
from django.urls import path, re_path
from django.contrib.staticfiles.views import serve as serve_static
from django.views.decorators.http import require_safe
from django.views.static import serve

from .models import Contacts, Document, Page, Partner, Publication
from .feedback import challenge, feedback
from .attachments import attachment_file, attachment_rows


def document_data(doc):
    row = {"title": doc.title, "title_tt": doc.title_tt, "category": doc.category}
    if doc.file:
        try:
            return {
                **row, "url": doc.file.url, "download": f"/documents/{doc.pk}/download/",
                "size": doc.file.size,
            }
        except FileNotFoundError:
            pass
    if doc.url:
        return {**row, "url": doc.url, "download": doc.url, "size": None}
    return None


@require_safe
def content(request):
    from .siteblocks import public_blocks

    entries = []
    for item in Publication.objects.filter(published=True):
        cover = item.cover
        if item.image and item.image.storage.exists(item.image.name):
            cover = item.image.url
        if item.kind == "slide" and not cover:
            continue
        entries.append({
            "id": item.pk, "body": item.body, "body_tt": item.body_tt,
            "kind": item.kind, "title": item.title, "title_tt": item.title_tt,
            "label": item.label, "label_tt": item.label_tt, "date": item.date,
            "cover": cover, "url": item.url,
        })
    documents = []
    for doc in Document.objects.filter(published=True):
        if row := document_data(doc):
            documents.append({**row, "id": doc.pk})
    pages = []
    for page in Page.objects.filter(published=True).prefetch_related("documents", "attachments"):
        pages.append({
            "attachments": attachment_rows(page),
            "id": page.pk, "section": page.section, "slug": page.slug,
            "title": page.title, "title_tt": page.title_tt,
            "body": page.body, "body_tt": page.body_tt,
            "links": page.links, "in_menu": page.in_menu, "position": page.position,
            "documents": [doc.pk for doc in page.documents.all() if doc.published],
        })
    contacts = Contacts.objects.values("phone", "email", "address", "address_tt", "hours",
                                       "hours_tt", "departments", "departments_tt").first()
    partners = Partner.objects.filter(published=True).values("title", "title_tt", "url")
    return JsonResponse({**public_blocks(), "publications": entries, "documents": documents, "pages": pages,
                         "contacts": contacts, "partners": list(partners), "preview": settings.LOCAL_PREVIEW})


@require_safe
def document_file(request, pk=None, filename=None):
    docs = Document.objects.all() if request.user.has_perm("college.view_document") else Document.objects.filter(published=True)
    if filename:
        doc = get_object_or_404(docs, file=f"documents/{filename}")
    else:
        doc = get_object_or_404(docs, pk=pk)
    if not doc.file or not doc.file.storage.exists(doc.file.name):
        if doc.url:
            return redirect(doc.url)
        raise Http404
    return FileResponse(doc.file.open("rb"), as_attachment=pk is not None,
                        filename=f"{doc.title}.pdf", content_type="application/pdf")


@require_safe
def index(request, section=None, slug=None, pk=None):
    if slug:
        get_object_or_404(Page, section=section, slug=slug, published=True)
    if pk is not None:
        kind = "news" if section == "news" else "notice"
        get_object_or_404(Publication, pk=pk, kind=kind, published=True)
    return serve(request, "index.html", document_root=settings.BASE_DIR / "dist")


def picture(request, filename):
    items = Publication.objects.all()
    if not request.user.has_perm("college.view_publication"):
        items = items.filter(published=True)
    item = get_object_or_404(items, image="images/" + filename)
    mime = mimetypes.guess_type(filename)[0]
    if mime not in ("image/jpeg", "image/png", "image/webp") or not item.image.storage.exists(item.image.name):
        raise Http404
    return FileResponse(item.image.open("rb"), content_type=mime)


sections = "|".join(code for code, _ in Page.SECTIONS)
urlpatterns = [
    path("", index),
    path("documents/", index),
    path("sveden/document/", index),
    path("documents/<int:pk>/download/", document_file),
    path("media/documents/<path:filename>", document_file),
    path("media/images/<path:filename>", picture),
    path("api/challenge/", challenge),
    path("api/feedback/", feedback),
    path("attachments/<int:pk>/", attachment_file),
    path("data.json", content),
    re_path(r"^(?:contacts|partners|sitemap|terms|privacy|cookies|consent|news|announcements)/$", index),
    re_path(r"^(?P<section>news|announcements)/(?P<pk>[0-9]{1,9})/$", index),
    re_path(rf"^(?P<section>{sections})/(?:(?P<slug>[-a-zA-Z0-9_]+)/)?$", index),
]
if settings.ADMIN_PATH and settings.ADMIN_IPS:
    urlpatterns.append(path(settings.ADMIN_PATH + "/", admin.site.urls))
mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("font/woff2", ".woff2")
if settings.LOCAL_PREVIEW:
    urlpatterns.append(path("static/<path:path>", serve_static, {"insecure": True}))
    for folder in ["assets", "images"]:
        urlpatterns.append(path(f"{folder}/<path:path>", serve, {
            "document_root": settings.BASE_DIR / "dist" / folder,
        }))
