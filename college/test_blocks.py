from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.test import TestCase
from django.urls import reverse

from .models import MenuLink, MenuSection, Page, SiteBlock, SiteLabel
from .siteblocks import menu_url, public_blocks


class SiteBlockTests(TestCase):
    def test_seed_in_both_languages(self):
        data = public_blocks()
        self.assertEqual([s["key"] for s in data["sections"]], [key for key, _ in Page.SECTIONS])
        self.assertEqual({s["key"] for s in data["labels"]}, {key for key, _ in SiteLabel.PAGES})
        self.assertEqual({b["key"] for b in data["blocks"]},
                         {"about", "brand", "privacy", "consent", "terms", "cookies"})
        for model in (MenuSection, MenuLink, SiteBlock, SiteLabel):
            for item in model.objects.all():
                item.full_clean()

    def test_link_destinations(self):
        for value in ("/", "/contacts/#address", "https://edu.tatar.ru/"):
            menu_url(value)
        for value in ("//example.org", "/\\example.org", "/\n/example.org",
                      "javascript:void(0)", "http://example.org/", "https://user@example.org/"):
            with self.subTest(value=value), self.assertRaises(ValidationError):
                menu_url(value)

    def test_only_one_visible_intro(self):
        draft = SiteBlock(key="about", title="Тест", title_tt="Тест", body="Тест", body_tt="Тест")
        with self.assertRaises(ValidationError):
            draft.full_clean()
        draft.published = False
        draft.full_clean()
        draft.save()
        self.assertNotIn("Тест", str(public_blocks()["blocks"]))

    def test_admin_edits_reach_site(self):
        self.client.force_login(get_user_model().objects.create_superuser(username="editor"))
        row = MenuSection.objects.get(key="students")
        result = self.client.post(reverse("admin:college_menusection_change", args=[row.pk]), {
            "title": "Студентам", "title_tt": "Студентларга", "position": 0,
        })
        self.assertEqual(result.status_code, 302)
        url = reverse("admin:college_menulink_add")
        form = dict(section="students", position=0, published="on",
                    title="Контакты", title_tt="Элемтә", url="/contacts/")
        self.assertEqual(self.client.post(url, form).status_code, 302)
        data = self.client.get("/data.json").json()
        self.assertEqual(data["sections"][0], dict(key="students", title="Студентам",
                                                   title_tt="Студентларга", position=0, in_menu=False))
        self.assertEqual(data["links"][0]["url"], "/contacts/")
        MenuLink.objects.filter(section="students").update(published=False)
        self.assertNotIn("/contacts/", [link["url"] for link in public_blocks()["links"]])
