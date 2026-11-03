# MASTERKIT — responsive / accessibility QA

Дата аудита: 25.10.2026  
Режим: независимый статический аудит HTML/CSS/JS, без изменения исходников.  
Viewport-матрица: `1440`, `1024`, `768`, `390`, `320` px.

## Краткий итог

В проекте есть рабочий responsive-слой, но он конкурирует с несколькими inline-реализациями и поздними override-блоками. Наиболее серьёзные риски — warranty-панели, которые CSS принудительно показывает даже с `hidden`, 768px-сетка страницы деталей и страницы «О компании», недоступная кнопка закрытия search popup, а также неинтерактивные поиски/фильтры на дилерах и текстовых страницах.

P0: не обнаружен.

P1: исправить до следующего визуального наполнения и перед ручным приёмочным тестом.

P2: исправить в рамках финального responsive/accessibility polish.

## Проверяемый scope

- `masterkit-home.html` — home;
- `catalog-groups.third.html` — текущая routed-версия каталога товарных групп;
- `catalog-groups.html` — legacy/experimental вариант, проверен на якоря и responsive-правила;
- `catalog-search.html` — отдельный поиск по артикулу/машине;
- `masterkit-parts-catalog.html` — результат поиска по автомобилю;
- `masterkit-dealers.html` — «Где купить»;
- `masterkit-about.html` — «О компании»;
- `masterkit-warranty.html` — гарантия;
- `masterkit-news.html` — список новостей;
- `masterkit-news-article.html` — статья новости.

Общие слои: `masterkit-responsive.css`, `masterkit-pages-system.css`, `masterkit-grid-system.css`, `masterkit-header.css`, page-specific CSS, inline CSS в HTML и связанные JS.

## Breakpoint matrix

Обозначения: `R` — есть существенный риск; `C` — проверка без найденного критичного layout-рискa; `D` — зависит от ориентации/состояния компонента.

| Страница | 1440 | 1024 | 768 | 390 | 320 |
|---|---:|---:|---:|---:|---:|
| Home | C | C | C | R | R |
| Catalog groups (`third`) | C | C | D | R | R |
| Catalog groups (`legacy`) | C | C | D | R | R |
| Catalog search | C | C | R | R | R |
| Parts catalog | C | C | R | C/R | C/R |
| Dealers | C | C | C | R | R |
| About | C | C | R | C | C |
| Warranty | C | C | C | R | R |
| News | C | C | C | C/R | C/R |
| News article | C | C | C | C/R | C/R |

Порог `1024` важен: общая tablet-ветка начинается с `max-width: 1023px`, поэтому ровно на 1024px сохраняется шестиколоночная desktop-геометрия. Порог `768` попадает в tablet-ветки, но ещё не попадает в некоторые page-specific `max-width: 760/700px` правила.

## P1 — высокий приоритет

### P1-01 — скрытые warranty-панели принудительно отображаются

`masterkit-warranty.css:187-188` задаёт:

```css
.warranty-benefit-panel[hidden],
.warranty-faq-panel[hidden] { display: block; }
```

В HTML закрытые панели имеют `hidden` и кнопки `aria-expanded="false"` (`masterkit-warranty.html:86-89`, `165-168`). Авторское CSS отменяет нативное скрытие, поэтому визуальное состояние, DOM-состояние и доступность расходятся. На 390/320 это дополнительно раздувает вертикальный поток и ухудшает чтение FAQ/гарантийных условий.

Ожидаемое исправление: не переопределять `[hidden]`; если нужна анимация, использовать отдельный класс/атрибут состояния и корректно синхронизировать `aria-expanded`, `aria-controls` и `hidden`.

### P1-02 — 768px: parts catalog использует 4 явные колонки и placement до 6-й

В `masterkit-parts-catalog.html:630-635` при `min-width:701px` задаются `grid-template-columns: var(--grid-columns)`, `row-title: 1 / span 2`, `sku-cell: 3 / span 3`, `specs: 6`. При ширине 768px `masterkit-responsive.css:10-15` меняет `--mk-grid-columns` на 4 колонки. В результате placement уходит в implicit columns 5–6, что создаёт риск сжатия, непредсказуемой ширины строк и horizontal overflow в раскрытом товаре.

Ожидаемое исправление: отдельная согласованная tablet-сетка для parts catalog либо сохранение 6 колонок только при ширине, где они физически помещаются.

### P1-03 — кнопка закрытия search popup уходит за viewport

В `catalog-search.css:112` `.compat-close` имеет `right:-48px`. На 768px popup уже почти занимает viewport (`catalog-search.css:172`), поэтому кнопка оказывается за правым краем. На 390/320 `catalog-search.css:176` задаёт для внешней кнопки `top:-48px`, то есть она располагается над full-screen dialog и может быть недоступна указателем и плохо доступна визуально.

Ожидаемое исправление: держать close control внутри границ dialog на всех ширинах; проверить Escape, touch target и возврат фокуса.

### P1-04 — режимы поиска на `catalog-search.html` недоступны с клавиатуры

`catalog-search.html:60-64` использует `span role="tab"`, а `catalog-search.js:1263-1267` слушает только `click`. У элементов нет `tabindex`, `role="tablist"`, keyboard navigation и focus state. Пользователь клавиатуры может попасть в input, но не может переключить «По детали / По машине / По двигателю».

Ожидаемое исправление: заменить на `button` в `tablist` или добавить полноценный roving tabindex/Arrow navigation и связать вкладки с панелями через `aria-controls`.

### P1-05 — 768px: About сохраняет desktop placement поверх 4-col grid

`masterkit-responsive.css:48-55` переводит `.split-section`, `.partner-section`, `.contact-section` на 4 колонки до 1023px. При этом inline CSS `masterkit-about.html:40`, `66`, `77`, `97` оставляет placement `grid-column: 3 / span 4`, `4 / span 3` и аналогичные desktop-значения. На 768px это создаёт implicit columns и риск растянутого/сжатого контента, особенно в quality, partners и contacts sections.

Ожидаемое исправление: добавить согласованную tablet-геометрию на 768px или перейти на block/2-col layout раньше, до применения 4-col токена.

### P1-06 — форма контактов About не является формой

В `masterkit-about.html:98-103` поля «ФИО», «Компания», «Email», «Телефон» и сообщение — обычные `div.field`, а не `input/textarea`; labels отсутствуют. Кнопка «Отправить» имеет `type="button"` и не имеет submit-логики. На всех ширинах это выглядит как форма, но не принимает данные и не доступно assistive technology.

### P1-07 — «Где купить» содержит декоративный поиск вместо control

`masterkit-dealers.html:6` выводит поиск как `h1` с символом `⌕`, а не как input/form. Баннер «Показать все точки продаж списком» также является обычным `div`, без button/link и состояния. Ссылки магазинов используют `href="#"`. На 390/320 карточки переходят в одну колонку (`masterkit-responsive.css:235-245`), но `map-wrap` остаётся `height:420px` и `overflow:hidden`; пять карточек по `min-height:105px` не помещаются в один вертикальный overlay и нижние карточки могут быть обрезаны.

### P1-08 — текстовые новости не имеют интерактивного маршрута

В `masterkit-news.html:6-7` карточки новостей — `article` без ссылок, фильтры имеют `href="#"`, CTA «Найти» — кнопка без обработчика и без input. В `masterkit-news-article.html:40` related cards также не являются ссылками. На мобильных layout перестраивается, но пользователь не может открыть материал или выполнить фильтрацию.

### P1-09 — карточки каталога имеют focusable wrapper и нерабочие действия

В `catalog-groups.third.html:424-428` динамический tile рендерится как `article tabindex="0"` с кнопками «Описание» и «Где купить». В inline script нет обработчиков этих кнопок: search flow обрабатывается в `catalog-groups.third.html:666-673`, но tile actions — нет. Это создаёт ложные focus targets и dead-end controls на desktop и mobile. Аналогичная проблема присутствует в `catalog-groups.html:308-316`.

## P2 — средний и низкий приоритет

### P2-01 — 320/390px: таблицы catalog groups требуют горизонтального скролла

В `catalog-groups.third.html:202-203` `.table-row` получает `min-width:620px` и контейнер `overflow-x:auto`. Это предотвращает page-level overflow, но таблица значительно шире viewport на 320/390px. Нужны явный affordance скролла, корректный focus/keyboard scroll и проверка, что пользователь понимает наличие скрытых колонок. В legacy-версии то же правило находится в `catalog-groups.html:104-105`.

### P2-02 — 320/390px: home news card имеет конфликт фиксированных высот

`masterkit-home-system.css:521-524` задаёт `.home-news-card .copy { min-height:380px; }`, а `masterkit-responsive.css:250-252` на ширине до 480px задаёт самой карточке `height/min-height:420px`. С учётом изображения и внутренних отступов содержимое близко к пределу или может обрезаться через `overflow:hidden`. Проверить длинные русские заголовки и VoiceOver/увеличенный текст на 390 и 320.

### P2-03 — Home CTA search визуально похож на input, но им не является

`masterkit-home.html:50` использует `span.home-cta-placeholder` и ссылку на dealers вместо поля поиска. В `masterkit-home-system.css:610-620` placeholder desktop ещё имеет `white-space:nowrap`; mobile override есть (`masterkit-responsive.css:230-232`), но интерактивного ввода нет. Это функциональный и accessibility-риск, особенно потому что элемент визуально заявлен как поиск города/магазина.

### P2-04 — каталог groups использует несуществующие внутренние якоря

В `catalog-groups.third.html:235-240` и legacy `catalog-groups.html:140-145` навигация ссылается на `#about`, `#where-to-buy`, `#warranty`, но соответствующих `id` на этих страницах нет. Нажатие меняет URL/позицию без перехода к содержимому.

### P2-05 — Home и page links содержат dead anchors

- `masterkit-home.html:47`: подписка использует `href="#"`;
- `masterkit-home.html:45`: ссылка «Вступить в клуб» ведёт на `masterkit-about.html#club`, но `#club` отсутствует;
- `masterkit-news.html:6` и `masterkit-dealers.html:6-7`: фильтры, сайты продавцов и region tabs используют `href="#"`.

### P2-06 — long nowrap labels требуют проверки на 320px

В `catalog-search.css:23-24`, `58-60`, `catalog-search.css:88`, `92` и parts catalog используются `white-space:nowrap` для input suggestion, suggestion code, product title и tags. Часть контейнеров имеет `overflow:hidden`/ellipsis, часть — нет. На 320px нужно отдельно проверить длинные русские названия, article code, product description и product tags; недопустимы незаметная обрезка и появление page-level horizontal scroll.

### P2-07 — parts catalog имеет много последовательных inline override-слоёв

`masterkit-parts-catalog.html:7-639` содержит несколько повторных деклараций `.details`, `.detail-main`, `.right`, `.row-button` и breakpoint-блоков. Последние правила меняют смысл предыдущих, а разные пороги используют `650`, `700`, `850`, `900`, `1050`, `1200`, `1400`. Это повышает риск регрессий при изменении данных карточки и особенно затрагивает 768px/1024px. Нужно оставить одну authoritative responsive-ветку.

### P2-08 — focus/ARIA contract неполный в общих page header

В `masterkit-parts-catalog.html:646-648` пункты `site-nav` — `span`, а не links; на parts catalog пользователь не может перейти из header в «О компании», «Продукция», «Где купить» и «Гарантия». На остальных страницах header links в основном присутствуют, но на 390/320 текст search link скрывается (`font-size:0`) и остаётся только иконка без собственного visible text; нужен проверенный accessible name и понятный touch target.

### P2-09 — hard-coded line breaks ухудшают reflow

Есть принудительные `<br>` в hero/news/warranty copy: `masterkit-home.html:9`, `masterkit-news.html:7`, `masterkit-news-article.html:24`, `masterkit-warranty.html:113-116`, `154`. На заданных ширинах они могут создавать orphan lines и лишнюю высоту; проверить при длинном русском тексте, zoom 200% и увеличенном системном шрифте.

## Accessibility observations by page

### Home

Плюсы: локальные изображения имеют alt, аккордеоны используют real buttons и `aria-expanded`, focus-visible rules есть. Риски: home CTA search не input; newsletter и news cards не имеют законченного маршрута; `#club` не существует; часть изображений marketplace имеет alt, но контейнер с `aria-label` не заменяет links/actions.

### Catalog groups

Плюсы: skip-link, landmark navigation, focus-visible, search-flow mode buttons в routed `third` version. Риски: tile wrappers `tabindex`, dead tile actions, missing header anchors, horizontal table scroll. Legacy `catalog-groups.html` дополнительно использует standalone spans/inline experiment layer и не должна оставаться отдельным production flow.

### Catalog search

Плюсы: real search form/input, live suggestions, dialog, Escape and focus restoration are present. Риски: mode tabs are spans without keyboard access; dialog close can be outside viewport; generated suggestion row is a clickable div while only nested SKU button is keyboard-focusable; ensure `aria-controls`/`aria-labelledby` stay valid after header variant switch.

### Parts catalog

Плюсы: row open controls are real buttons with `aria-controls`/`aria-expanded`, reset controls and dialog labels exist. Риски: tablet grid conflict at 768px, header nav spans, complex override cascade, expandable detail semantics should be rechecked after every content change.

### Dealers

Плюсы: main list and page sections have usable IDs. Риски: fake search, fake list toggle, fake region filters, `href="#"` dealer links, missing real map/list interaction and mobile card clipping.

### About

Плюсы: `details/summary` is used for quality accordion and page sections have labels/IDs. Риски: contact form is made from divs; 768px grid placement is not adapted to the 4-col global token; header search is a link to the third catalog rather than the canonical `catalog-search.html`.

### Warranty

Плюсы: accordion triggers are buttons and have `aria-expanded`; mobile tags scroll horizontally. Риск P1: `[hidden] { display:block }` violates the expected state contract. Document «Скачать» links are currently anchors to `#question`, not downloads.

### News / article

Плюсы: responsive grid collapses to two columns/tablet and one column/mobile; article images have descriptive alt. Риски: cards and related cards are not links; filter tabs and CTA are placeholders; article header explicitly removes max-width (`masterkit-news-article.html:13`), so long title wrapping needs a 320px check.

## Local assets and links check

- Literal local `src`, stylesheet `href` and CSS `url(...)` targets for scoped pages resolve to existing files.
- Dynamic template tokens `${image}` / `${row.image}` were excluded from the missing-asset result because they are generated at runtime; they still require runtime verification after data changes.
- Broken/missing internal fragments found: `#about`, `#where-to-buy`, `#warranty` in both catalog groups variants; `masterkit-about.html#club` from Home.
- Placeholder links `href="#"` found on Home newsletter, Dealers cards/region tabs and News filters.
- No source HTML/CSS/JS was modified by this audit.

## Checks performed

- Проверены all scoped HTML pages, inline styles and shared CSS/JS layers.
- Сопоставлены media-query branches for 1440/1024/768/390/320.
- Проверены `width`, `min-width`, `height`, `overflow`, `white-space`, fixed/sticky elements, grid placement and table min-widths.
- Проверены typography wrapping risks for long Russian headings, article codes, product descriptions and mobile cards.
- Проверены interactive semantics: real buttons/links/inputs, labels, focus-visible, keyboard paths, `aria-expanded`, `aria-controls`, `role=tab`, dialog close and focus restoration.
- Проверены `prefers-reduced-motion` rules in shared layers and page-specific implementations.
- Проверены literal local asset references and same-page/cross-page fragment targets.

Это статический code-level QA по заданным viewport-веткам; он не заменяет финальный manual browser pass с реальным resize, keyboard-only navigation, VoiceOver/NVDA и zoom 200%.

## Приоритетный порядок исправлений

### P0

Нет найденных P0-блокеров.

### P1

1. Убрать override `display:block` для `[hidden]` в warranty.
2. Пересобрать 768px grid contract для parts catalog и About.
3. Вернуть close control search dialog внутрь viewport на 768/390/320.
4. Сделать search mode tabs keyboard-accessible.
5. Превратить About contact fields в настоящую form с labels/inputs/textarea.
6. Реализовать dealers search/list/filter controls и не оставлять `href="#"`.
7. Связать news cards/filters/CTA с реальными маршрутами.
8. Убрать ложную интерактивность catalog tiles или подключить реальные actions.

### P2

1. Добавить mobile affordance для горизонтальных catalog tables.
2. Убрать конфликт fixed heights у Home news cards.
3. Синхронизировать Home/Dealer/News search components с canonical search.
4. Исправить missing fragments и download placeholders.
5. Сократить inline override cascade parts catalog.
6. Провести отдельный pass на nowrap, hard `<br>`, 200% zoom и enlarged text.
