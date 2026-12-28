# Документы старого сайта

[Миграция 0007](../college/migrations/0007_materials.py) дополняет 37 страниц ссылками на 60 файлов колледжа. Положение о симуляционно-аккредитационном центре относится к двум видам аккредитации, поэтому в списке 61 позиция. Подписи доступны на русском и татарском языках.

Источники — [локальные акты колледжа](https://www.nabmedkoll.ru/index.php/svedeniya-ob-obrazovatelnoj-organizaczii/dokumenty/lokalnye-normativnye-akty) и перечень баз практики. Запросы HEAD к 60 адресам получили HTTP 200 и ожидаемый тип содержимого для 59 PDF и одного DOC. Проверка не подтверждает действующую редакцию каждого документа. Отдельно сверьте материалы прошлых учебных лет с ответственными подразделениями.

[Миграция 0009](../college/migrations/0009_study_links.py) дополняет 20 страниц 62 ссылками для абитуриентов, студентов и слушателей. Команда `python manage.py import_materials` копирует доступные PDF, DOCX и XLSX с официального сайта во вложения. При совпадении обоих заголовков страница показывает локальную копию вместо исходной ссылки. При снятии вложения с публикации остаётся исходная ссылка, её нужно удалить отдельно, если требуется убрать материал полностью. Для старых DOC, XLS и материалов, которые не удалось перенести, сохраните каталог `/images/stories/` и прежние пути на домене.

Миграция пропускает удалённые страницы и уже добавленные адреса, сохраняя подписи редактора. Обратная миграция оставляет ссылки в базе, чтобы не удалить вручную добавленные материалы.

## Реестр

| Номер страницы по ТЗ | Документ |
| --- | --- |
| 3 | [Положение о колледже](https://www.nabmedkoll.ru/images/stories/1laa.pdf) |
| 3 | [Положение об официальном сайте](https://www.nabmedkoll.ru/images/stories/la922.pdf) |
| 4 | [Учебные отделения](https://www.nabmedkoll.ru/images/stories/12.pdf) |
| 4 | [Юридическая служба](https://www.nabmedkoll.ru/images/stories/16laa.pdf) |
| 4 | [Кадровая служба](https://www.nabmedkoll.ru/images/stories/37laa.pdf) |
| 4 | [Хозяйственная служба](https://www.nabmedkoll.ru/images/stories/38laa.pdf) |
| 6 | [Сокращённые и ускоренные программы](https://www.nabmedkoll.ru/images/stories/49.pdf) |
| 7 | [Разработка и утверждение программ](https://www.nabmedkoll.ru/images/stories/70.pdf) |
| 8 | [Трудовой распорядок сотрудников](https://www.nabmedkoll.ru/images/stories/la2.pdf) |
| 9 | [Столовая и буфет](https://www.nabmedkoll.ru/images/stories/35laa.pdf) |
| 12 | [Бухгалтерско-экономическая служба](https://www.nabmedkoll.ru/images/stories/32laaa.pdf) |
| 13 | [Переход с платного на бесплатное обучение](https://www.nabmedkoll.ru/images/stories/45.pdf) |
| 15 | [Опросы получателей образовательных услуг](https://www.nabmedkoll.ru/images/stories/57laa.pdf) |
| 16 | [Управление охраной труда](https://www.nabmedkoll.ru/images/stories/79laa.pdf) |
| 16 | [Комиссия по охране труда](https://www.nabmedkoll.ru/images/stories/82laa.pdf) |
| 16 | [Управление профессиональными рисками](https://www.nabmedkoll.ru/images/stories/100la.pdf) |
| 17 | [Предотвращение конфликта интересов при закупках](https://www.nabmedkoll.ru/images/stories/104.pdf) |
| 18 | [Защита данных работников](https://www.nabmedkoll.ru/images/stories/48.pdf) |
| 18 | [Конфиденциальная информация](https://www.nabmedkoll.ru/images/stories/50.pdf) |
| 19 | [Положение о приёмной комиссии (2023/24)](https://www.nabmedkoll.ru/images/stories/2023-2024/LA29.pdf) |
| 23 | [Положение о вступительных испытаниях (2023/24)](https://www.nabmedkoll.ru/images/stories/2023-2024/LA63.pdf) |
| 26 | [Положение о подготовительных курсах (2022)](https://www.nabmedkoll.ru/images/stories/2022-2023/LA/la_31_2022.pdf) |
| 28 | [Режим занятий](https://www.nabmedkoll.ru/images/stories/72.pdf) |
| 29 | [Распорядок для студентов](https://www.nabmedkoll.ru/images/stories/ilovepdf_merged.pdf) |
| 29 | [Самостоятельная работа студентов](https://www.nabmedkoll.ru/images/stories/2022-2023/LA/la_19_2022.pdf) |
| 29 | [Государственная итоговая аттестация](https://www.nabmedkoll.ru/images/stories/21.pdf) |
| 29 | [Текущий контроль и промежуточная аттестация](https://www.nabmedkoll.ru/images/stories/22.pdf) |
| 29 | [Ликвидация академической задолженности](https://www.nabmedkoll.ru/images/stories/43.pdf) |
| 29 | [Перезачёт и переаттестация дисциплин](https://www.nabmedkoll.ru/images/stories/53.pdf) |
| 29 | [Индивидуальный учебный план](https://www.nabmedkoll.ru/images/stories/71.pdf) |
| 30 | [Места проведения практики (31.10.2023, DOC)](https://www.nabmedkoll.ru/images/stories/31.10.2023_SpisokMO_PRAKTIKA.doc) |
| 30 | [Положение о практике студентов](https://www.nabmedkoll.ru/images/stories/LA13.pdf) |
| 33 | [Выпускная квалификационная работа](https://www.nabmedkoll.ru/images/stories/51.pdf) |
| 33 | [Выполнение и защита курсовой работы](https://www.nabmedkoll.ru/images/stories/56.pdf) |
| 33 | [Индивидуальный проект](https://www.nabmedkoll.ru/images/stories/105la.pdf) |
| 35 | [Положение о библиотеке](https://www.nabmedkoll.ru/images/stories/40laa.pdf) |
| 36 | [Стипендии и материальная поддержка](https://www.nabmedkoll.ru/images/stories/25.pdf) |
| 38 | [Симуляционно-аккредитационный центр](https://www.nabmedkoll.ru/images/stories/90.pdf) |
| 39 | [Симуляционно-аккредитационный центр](https://www.nabmedkoll.ru/images/stories/90.pdf) |
| 40 | [Целевой приём и трудоустройство выпускников](https://www.nabmedkoll.ru/images/stories/66.pdf) |
| 40 | [Положение о службе трудоустройства](https://www.nabmedkoll.ru/images/stories/93.pdf) |
| 43 | [Положение об отделе ДПО](https://www.nabmedkoll.ru/images/stories/5.pdf) |
| 44 | [Отчисление, восстановление и перевод слушателей](https://www.nabmedkoll.ru/images/stories/68.pdf) |
| 46 | [Дистанционное обучение в отделе ДПО](https://www.nabmedkoll.ru/images/stories/67.pdf) |
| 48 | [Организация обучения по дополнительным профессиональным программам](https://www.nabmedkoll.ru/images/stories/666.pdf) |
| 49 | [Методический кабинет](https://www.nabmedkoll.ru/images/stories/10laa.pdf) |
| 49 | [Цикловая методическая комиссия](https://www.nabmedkoll.ru/images/stories/17laa.pdf) |
| 49 | [Учебно-методическое обеспечение](https://www.nabmedkoll.ru/images/stories/2022-2023/LA/la_18_2022.pdf) |
| 51 | [Стажировка преподавателей](https://www.nabmedkoll.ru/images/stories/11laaa.pdf) |
| 51 | [Повышение квалификации сотрудников](https://www.nabmedkoll.ru/images/stories/61laa.pdf) |
| 52 | [Расчёт учебной нагрузки](https://www.nabmedkoll.ru/images/stories/91laa.pdf) |
| 53 | [Дифференцированный зачёт](https://www.nabmedkoll.ru/images/stories/102laa.pdf) |
| 59 | [Положение о воспитательной работе](https://www.nabmedkoll.ru/images/stories/58laa.pdf) |
| 59 | [Студенческое самоуправление](https://www.nabmedkoll.ru/images/stories/28laa.pdf) |
| 64 | [Спортивная и оздоровительная работа](https://www.nabmedkoll.ru/images/stories/42.pdf) |
| 66 | [Совет по профилактике правонарушений](https://www.nabmedkoll.ru/images/stories/58-1laa.pdf) |
| 67 | [Учебная эвакуация](https://www.nabmedkoll.ru/images/stories/2022-2023/LA/la_97_2022.pdf) |
| 68 | [Методическое объединение кураторов](https://www.nabmedkoll.ru/images/stories/14laa.pdf) |
| 68 | [Положение о кураторе группы](https://www.nabmedkoll.ru/images/stories/26laa.pdf) |
| 68 | [Староста и совет старост](https://www.nabmedkoll.ru/images/stories/27laa.pdf) |
| 68 | [Совет родителей](https://www.nabmedkoll.ru/images/stories/99laa.pdf) |
