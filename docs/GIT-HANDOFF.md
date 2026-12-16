# Карта передачи проекта в Git

Документ нужен для передачи текущего frontend-прототипа разработчикам без смешивания независимых задач в одном коммите.

## Архитектура

```text
bootstrap
  -> application
    -> domain
  -> infrastructure (mock / HTTP)
  -> presentation
```

Страницы не должны напрямую знать, откуда пришли данные. Для замены моков на реальные данные используются репозитории и контракты из `src/infrastructure` и `src/domain`.

## Что считать готовым

- Вёрстка и состояния страниц работают на демонстрационных данных.
- Новости, каталог, «Где купить» и каталог соответствий имеют отдельные границы данных.
- Для каталога и каталога соответствий предусмотрен HTTP-слой.
- CMS каталога является development-прототипом и сохраняет данные локально.
- Production API, авторизация, роли редакторов и серверное хранение пока не входят в frontend-прототип.

## Границы коммитов

Изменения следует передавать отдельными логическими коммитами:

1. `docs`: документация для разработчиков и API-контракт.
2. `catalog`: CMS плиточного каталога и правила раскладки карточек.
3. `compatibility`: адаптер и контракт каталога соответствий.
4. `dealers`: страница «Где купить» и её изображения.
5. `news`: новости, статьи и CMS новостей.
6. `home`: изменения главной страницы — только отдельным согласованным коммитом.

Не следует объединять эти группы в один коммит: тогда невозможно безопасно откатить одну страницу или подключить backend поэтапно.

## Текущая раскладка рабочего дерева

### 1. Документация

```text
docs/API-INTEGRATION.md
docs/news-cms-developer-report.html
docs/news-cms-developer-report.pdf
docs/news-cms-developer-report.txt
docs/GIT-HANDOFF.md
```

### 2. CMS и плиточный каталог

```text
config/site-manifest.json
src/bootstrap/entries/catalog-cms.js
src/bootstrap/legacy-entries/masterkit-catalog-cms.js
src/domain/rules/catalog-card-id.js
src/domain/rules/catalog-content-validation.js
src/domain/rules/catalog-layout-pattern.js
src/presentation/pages/catalog/cms.js
src/presentation/pages/catalog/groups.js
src/presentation/templates/masterkit-catalog-cms.html
tests/application/catalog-content-validation.test.mjs
```

### 3. Каталог соответствий и API-проверка

```text
src/domain/rules/search.js
visual-qa/api-smoke.mjs
```

Эта группа требует проверки вместе с `docs/API-INTEGRATION.md`, если меняется сам контракт API.

### 4. Новости

```text
src/infrastructure/fixtures/news.js
src/presentation/pages/news.js
src/presentation/styles/masterkit-news.css
src/presentation/templates/masterkit-news-article.html
```

### 5. «Где купить»

```text
src/presentation/styles/masterkit-dealers.css
src/presentation/templates/masterkit-dealers.html
public/assets/figma/pages/marketplace-hero-bearing.png
public/assets/photostyle/marketplace-bearing-mobile.png
```

`public/assets/photostyle/marketplace-bearing-wide.png` пока не используется найденной разметкой и не должен попадать в коммит без отдельного решения.

### 6. Главная и общие стили

```text
masterkit-home.html
masterkit-home.css
public/assets/photostyle/tryon/club-mechanic-mobile.png
src/presentation/styles/masterkit-menu.css
src/presentation/styles/masterkit-parts-results.css
src/presentation/styles/masterkit-responsive.css
```

Эта группа не должна автоматически попадать в коммиты каталога или CMS. Её нужно согласовать отдельно.

## Что нельзя случайно отправить

- `dist/` — результат сборки, он генерируется командой `npm run build`.
- `node_modules/`, `.DS_Store`, временные отчёты и результаты visual QA.
- Изменения главной страницы вместе с каталогом или CMS.
- Новые изображения, которые не используются страницами.

Перед добавлением крупных изображений нужно проверить их использование и размер.

## Проверки перед передачей

```bash
git diff --check
npm test
npm run build
npm run check

MASTERKIT_API_BASE_URL=/qa-api \
MASTERKIT_API_FEATURES=catalog,dealers,news,forms \
npm run build
npm run test:api-browser

git status --short
git diff --name-only
```

`npm run consistency` также нужно запускать, но его текущие предупреждения по legacy-стилям и отсутствующему PDF гарантии следует считать отдельным техническим долгом, а не смешивать с задачами CMS.

## Формулировка для передачи

Текущая версия — frontend-прототип на демонстрационных данных. Компоненты страниц используют разделённые контракты и репозитории, поэтому подключение backend выполняется через HTTP-адаптеры без переписывания вёрстки. В документации отдельно отмечены готовые frontend-сценарии и задачи, требующие backend: авторизация, роли, серверное хранение, медиа и production API.
