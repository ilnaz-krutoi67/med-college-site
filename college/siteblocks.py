import re

from django.core.exceptions import ValidationError


def menu_url(value):
    """Допустим путь внутри сайта или внешняя HTTPS-ссылка без реквизитов."""
    from .models import https_url

    if re.search(r"[\\\s\x00-\x1f\x7f]", value):
        raise ValidationError("Адрес содержит недопустимые символы.")
    if value.startswith("/") and not value.startswith("//"):
        return
    https_url(value)


def public_blocks():
    from .models import MenuLink, MenuSection, SiteBlock, SiteLabel

    return {
        "sections": list(MenuSection.objects.values("key", "title", "title_tt", "position", "in_menu")),
        "labels": list(SiteLabel.objects.values("key", "title", "title_tt")),
        "links": list(MenuLink.objects.filter(published=True).values(
            "section", "title", "title_tt", "position", "url",
        )),
        "blocks": list(SiteBlock.objects.filter(published=True).values(
            "key", "title", "title_tt", "position", "body", "body_tt",
        )),
    }
