from django.core.exceptions import ValidationError
from django.core.validators import FileExtensionValidator, URLValidator
from django.db import models
from urllib.parse import urlsplit


def https_url(value):
    URLValidator(schemes=["https"])(value)
    if urlsplit(value).username is not None or "\\" in value:
        raise ValidationError("Используйте HTTPS-ссылку без логина и пароля.")


def validate_links(links):
    if not isinstance(links, list):
        raise ValidationError("Нужен список ссылок.")
    for link in links:
        if not isinstance(link, dict) or set(link) != {"label", "label_tt", "href"} or not all(
            isinstance(value, str) and value.strip() for value in link.values()
        ):
            raise ValidationError("Каждая ссылка должна содержать label, label_tt и href.")
        https_url(link["href"])


class Item(models.Model):
    title = models.CharField("Заголовок", max_length=240)
    title_tt = models.CharField("Заголовок на татарском", max_length=240)
    position = models.PositiveIntegerField("Порядок", default=0)
    published = models.BooleanField("Показывать на сайте", default=True)

    def __str__(self):
        return self.title

    class Meta:
        abstract = True
        ordering = ["position", "pk"]


class Publication(Item):
    kind = models.CharField("Раздел", max_length=12, choices=[
        ("slide", "Слайдер"), ("news", "Новости"), ("notice", "Объявления")
    ])
    date = models.DateField("Дата", null=True, blank=True)
    url = models.URLField("Ссылка", blank=True, validators=[https_url])
    body = models.TextField("Текст", blank=True)
    body_tt = models.TextField("Текст на татарском", blank=True)
    image = models.ImageField("Заменить изображение", upload_to="images/%Y/%m", blank=True)
    cover = models.CharField("Фото из комплекта сайта", max_length=64, blank=True, editable=False)
    label = models.CharField("Подпись слайда", max_length=90, blank=True)
    label_tt = models.CharField("Подпись на татарском", max_length=90, blank=True)

    def clean(self):
        if self.kind != "slide" and not self.url and not self.body:
            raise ValidationError({"body": "Укажите текст или адрес публикации."})
        if bool(self.body) != bool(self.body_tt):
            raise ValidationError("Заполните текст на обоих языках.")
        if self.kind == "slide" and not (self.cover or self.image):
            raise ValidationError({"image": "Загрузите фотографию слайда."})
        if self.image:
            FileExtensionValidator(["jpg", "jpeg", "png", "webp"])(self.image)
            if self.image.size > 8 * 1024 * 1024:
                raise ValidationError({"image": "Размер фотографии ограничен 8 МБ."})

    class Meta(Item.Meta):
        verbose_name = "публикация"
        verbose_name_plural = "слайды, новости и объявления"


class Document(Item):
    category = models.CharField("Группа", max_length=12, choices=[
        ("basic", "Основные документы"), ("local", "Локальные акты"), ("reports", "Отчёты")
    ])
    url = models.URLField("Официальный источник", blank=True, validators=[https_url], max_length=500)
    file = models.FileField("Файл PDF", upload_to="documents/%Y/%m", blank=True,
                            validators=[FileExtensionValidator(["pdf"])])

    def clean(self):
        if not self.file and not self.url:
            raise ValidationError("Загрузите PDF или укажите официальный источник.")
        if self.file and not self.file._committed:
            if self.file.size > 64 * 1024 * 1024:
                raise ValidationError({"file": "Размер PDF ограничен 64 МБ."})
            header = self.file.read(5)
            self.file.seek(0)
            if header != b"%PDF-":
                raise ValidationError({"file": "Ожидается файл PDF."})

    class Meta(Item.Meta):
        verbose_name = "документ"
        verbose_name_plural = "документы"


class Page(Item):
    SECTIONS = [
        ("sveden", "О колледже"), ("admission", "Абитуриентам"), ("students", "Студентам"),
        ("accreditation", "Аккредитация"), ("career", "Трудоустройство"), ("dpo", "Слушателям ОДПО"),
        ("teachers", "Педагогам"), ("skills", "Конкурсы"), ("campus", "Воспитательная работа"),
    ]
    section = models.CharField("Раздел", choices=SECTIONS, max_length=24)
    slug = models.SlugField("Адрес внутри раздела", max_length=100)
    body = models.TextField("Текст")
    body_tt = models.TextField("Текст на татарском")
    in_menu = models.BooleanField("Показывать в меню", default=True)
    links = models.JSONField("Материалы", default=list, blank=True, validators=[validate_links],
                             help_text='[{"label":"Заголовок","label_tt":"Исем","href":"https://…"}]')
    documents = models.ManyToManyField(Document, blank=True, verbose_name="Документы")

    def clean(self):
        if self.section == "sveden" and self.slug == "document":
            raise ValidationError({"slug": "Адрес занят страницей документов."})

    class Meta(Item.Meta):
        verbose_name = "страница"
        verbose_name_plural = "страницы и меню"
        constraints = [
            models.UniqueConstraint(fields=["section", "slug"], name="unique_section_page")
        ]


class Partner(Item):
    url = models.URLField("Сайт", validators=[https_url])

    class Meta(Item.Meta):
        verbose_name = "организация"
        verbose_name_plural = "учредитель и партнёры"


class Contacts(models.Model):
    phone = models.CharField("Телефон", max_length=32, default="+7 (8552) 34-60-00")
    email = models.EmailField("Публичная почта", default="med.kolledzh@tatar.ru")
    recipient = models.EmailField("Получатель обращений", default="med.kolledzh@tatar.ru")
    address = models.CharField("Адрес", max_length=180, default="Набережные Челны, ул. Орловская, 7")
    address_tt = models.CharField("Адрес на татарском", max_length=180, default="Яр Чаллы, Орловская ур., 7")
    hours = models.CharField("Часы приёма", max_length=120, default="Пн–пт с 8:00 до 16:30")
    hours_tt = models.CharField("Часы на татарском", max_length=120, default="Дүшәмбе–җомга 8:00–16:30")
    departments = models.TextField("Подразделения и телефоны")
    departments_tt = models.TextField("Подразделения и телефоны на татарском")

    def __str__(self):
        return "Контакты колледжа"

    class Meta:
        verbose_name = "настройки контактов"
        verbose_name_plural = "контакты и обратная связь"


from .attachments import Attachment  # noqa: E402,F401


from .siteblocks import menu_url


class MenuSection(models.Model):
    key = models.CharField("Раздел", choices=Page.SECTIONS, max_length=24, unique=True)
    title = models.CharField("Название", max_length=120)
    title_tt = models.CharField("Название на татарском", max_length=120)
    position = models.PositiveIntegerField("Порядок", default=0)
    in_menu = models.BooleanField("Показывать в меню", default=True,
                                  help_text="Скрытый раздел останется доступен по ссылке и в карте сайта.")

    def __str__(self):
        return self.title

    class Meta:
        ordering = ["position", "pk"]
        verbose_name = "раздел меню"
        verbose_name_plural = "разделы меню"


class MenuLink(Item):
    section = models.CharField("Где показывать", max_length=24, choices=[
        ("header", "Основное меню"), ("footer", "Подвал"), ("social", "Социальные сети"),
        *Page.SECTIONS,
    ])
    url = models.CharField("Адрес", max_length=500, validators=[menu_url],
                           help_text="Укажите путь от корня сайта (/documents/) или полную ссылку с https://")

    class Meta(Item.Meta):
        verbose_name = "ссылка меню"
        verbose_name_plural = "ссылки меню и соцсети"


class SiteLabel(models.Model):
    PAGES = [
        ("home", "Главная"), ("documents", "Документы"), ("news", "Новости"),
        ("announcements", "Объявления"), ("contacts", "Контакты"), ("sitemap", "Карта сайта"),
        ("partners", "Учредитель и партнёры"), ("terms", "Пользовательское соглашение"),
        ("privacy", "Политика обработки персональных данных"), ("consent", "Согласие"),
        ("cookies", "Файлы cookie"),
    ]
    key = models.CharField("Страница", max_length=24, choices=PAGES, unique=True)
    title = models.CharField("Название", max_length=180)
    title_tt = models.CharField("Название на татарском", max_length=180)

    def __str__(self):
        return self.title

    class Meta:
        verbose_name = "название страницы"
        verbose_name_plural = "названия основных страниц"


class SiteBlock(Item):
    key = models.CharField("Расположение", max_length=24, choices=[
        ("brand", "Название и описание колледжа"), ("about", "Главная — о колледже"),
        *SiteLabel.PAGES, *Page.SECTIONS,
    ])
    body = models.TextField("Текст", help_text="В правовых документах {operator} означает название и адрес колледжа.")
    body_tt = models.TextField("Текст на татарском")

    class Meta(Item.Meta):
        verbose_name = "текстовый блок"
        verbose_name_plural = "тексты главной, разделов и правовых документов"
        constraints = [
            models.UniqueConstraint(fields=["key"], condition=models.Q(key__in=["brand", "about"], published=True),
                                    name="one_visible_brand_or_about",
                                    violation_error_message="Здесь уже опубликован блок. Отредактируйте его.")
        ]
