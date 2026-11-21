# MasterKit website — frontend handoff

Статическая frontend-версия сайта MasterKit для передачи в разработку и визуальной сверки.

## Открыть локально

Проект не требует сборки. Запустите любой статический сервер из корня проекта, например:

```bash
npx serve .
```

Затем откройте корневой URL. Главная страница — `masterkit-home.html`.

## Основные страницы

- `masterkit-home.html` — главная;
- `masterkit-about.html` — о компании;
- `catalog-groups.third.html` — каталог;
- `masterkit-dealers.html` — где купить;
- `masterkit-warranty.html` — гарантия;
- `masterkit-news.html` — новости;
- `masterkit-news-article.html` и `masterkit-promo-article.html` — статьи;
- `masterkit-parts-catalog.html` — результаты каталога.

## Структура

- `masterkit-*.html` — страницы;
- `masterkit-*.css`, `catalog-*.css` — стили и общие дизайн-токены;
- `masterkit-*.js`, `catalog-*.js` — клиентские сценарии;
- `assets/`, `fonts/`, `group-part-images/`, `masterkit-parts-images/` — изображения и шрифты.

Правила адаптации иерархических таблиц зафиксированы в [`.design/masterkit/TABLE-ADAPTATION-RULES.md`](.design/masterkit/TABLE-ADAPTATION-RULES.md).

## Публикация

Vercel публикует репозиторий как статический сайт. `vercel.json` направляет корневой адрес на существующую главную страницу, поэтому разметка страниц не дублируется и не меняется.

После подключения проекта к Vercel каждое изменение, отправленное в ветку `main`, будет обновлять одну и ту же production-ссылку.

## Интеграция с Bitrix

Это готовая frontend-основа. При переносе в Bitrix нужно сохранить существующие HTML, CSS, JavaScript, шрифты и ассеты, разнести страницы по шаблонам/компонентам Bitrix и заменить демонстрационные данные подключением к CMS и API. Vercel-версия остаётся визуальным эталоном, а production Bitrix будет развёрнут отдельно.
