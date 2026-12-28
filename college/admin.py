from django import forms
from django.contrib import admin

from .models import Contacts, Document, Page, Partner, Publication
from .attachments import AttachmentInline

admin.site.site_header = "НЧМК · Управление сайтом"


class ItemAdmin(admin.ModelAdmin):
    search_fields = ["title", "title_tt"]
    list_editable = ["position", "published"]


@admin.register(Publication)
class PublicationAdmin(ItemAdmin):
    list_display = ["title", "kind", "date", "position", "published"]
    list_filter = ["kind", "published"]

    def formfield_for_dbfield(self, db_field, request, **kwargs):
        if db_field.name in ("title", "title_tt"):
            kwargs["widget"] = forms.Textarea(attrs={"rows": 3})
        return super().formfield_for_dbfield(db_field, request, **kwargs)


@admin.register(Document)
class DocumentAdmin(ItemAdmin):
    list_display = ["title", "category", "position", "published"]
    list_filter = ["category", "published"]


@admin.register(Page)
class PageAdmin(ItemAdmin):
    inlines = [AttachmentInline]
    list_display = ["title", "section", "position", "in_menu", "published"]
    list_editable = ["position", "in_menu", "published"]
    list_filter = ["section", "published", "in_menu"]
    filter_horizontal = ["documents"]
    search_fields = ["title", "title_tt", "body", "body_tt"]


@admin.register(Partner)
class PartnerAdmin(ItemAdmin):
    list_display = ["title", "url", "position", "published"]


@admin.register(Contacts)
class ContactsAdmin(admin.ModelAdmin):
    def has_add_permission(self, request):
        return not Contacts.objects.exists() and super().has_add_permission(request)

    def has_delete_permission(self, request, obj=None):
        return False


from .models import MenuLink, MenuSection, SiteBlock, SiteLabel


@admin.register(SiteLabel)
class SiteLabelAdmin(admin.ModelAdmin):
    list_display = ["key", "title", "title_tt"]
    readonly_fields = ["key"]

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(MenuSection)
class MenuSectionAdmin(SiteLabelAdmin):
    list_display = ["key", "title", "title_tt", "position", "in_menu"]
    list_editable = ["position", "in_menu"]


@admin.register(MenuLink)
class MenuLinkAdmin(ItemAdmin):
    list_display = ["title", "section", "url", "position", "published"]
    list_filter = ["section", "published"]


@admin.register(SiteBlock)
class SiteBlockAdmin(ItemAdmin):
    list_display = ["title", "key", "position", "published"]
    list_filter = ["key", "published"]
    search_fields = ["title", "title_tt", "body", "body_tt"]
