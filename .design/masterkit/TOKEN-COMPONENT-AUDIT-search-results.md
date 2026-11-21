# Tokenization и component coverage — страница выдачи поиска

Дата аудита: 12.11.2026  
Scope: `masterkit-parts-catalog.html`, `masterkit-parts-results.css`, inline-стили страницы, shared header/search/components CSS/JS.

## Выполненный безопасный рефакторинг

- Inline result stylesheet вынесен в `masterkit-catalog-results.css` без изменения порядка CSS-слоёв.
- Генерируемая строка получила единый контракт `mk-catalog-result` и анатомию `mk-catalog-result__*`; прежние классы сохранены как совместимые state/layout hooks.
- Логика раскрытия, фильтрации, загрузки дополнительных товаров и compatibility dialog не переписывалась.
- В браузере подтверждены исходная высота страницы `2932px`, 31 результат и отсутствие горизонтального overflow на desktop; accessibility tree после рефакторинга продолжает видеть result rows как кнопки с состоянием collapsed.

## Короткий вывод

| Ось | Оценка | Статус |
|---|---:|---|
| Tokenization | Смешанная | Верхняя оболочка и search-слой используют `--mk-*`; выдача деталей частично живёт на inline/page-specific значениях |
| Component coverage | Частичная | Header, search, tags и compatibility dialog привязаны; основной result-row контракт остаётся page-specific |
| Responsive | Проверено | Desktop 1440, tablet 768 и mobile 390; горизонтального overflow не обнаружено |
| Состояния | Частично проверено | Default и open row подтверждены; dialog/table states требуют отдельного прохода |

## Доказательства

Скриншоты — полноэкранные desktop-снимки текущего локального checkout, 1440 px шириной. Зелёный — подтверждённый consumer; красный — зона риска или gap.

### Tokenization

![Tokenization coverage — desktop](/Users/malevichnastya/Claude/Projects/.design/masterkit/search-results-audit-screens/search-results-tokens-desktop-full.png)

### Component coverage

![Component coverage — desktop](/Users/malevichnastya/Claude/Projects/.design/masterkit/search-results-audit-screens/search-results-components-desktop-full.png)

Дополнительные необработанные responsive-снимки:

- [Desktop default](/Users/malevichnastya/Claude/Projects/visual-qa/runs/search-results-audit-2026-11-12/search-results-desktop.png)
- [Desktop раскрытая строка](/Users/malevichnastya/Claude/Projects/visual-qa/runs/search-results-audit-2026-11-12/search-results-desktop-open.png)
- [Mobile default](/Users/malevichnastya/Claude/Projects/visual-qa/runs/search-results-audit-2026-11-12/search-results-mobile.png)

## 1. Tokenization audit

### Что уже привязано

- `.mk-topbar`, `.mk-brand`, `.mk-logo`, `.mk-nav`, `.mk-search` используют shared header contract.
- `.search-line`, `.search-input-wrap`, `.search-input`, `data-mk-search-size="l"` используют канонический search L.
- Категорийные теги используют shared search/tag state layer и `--mk-*`-значения в `masterkit-parts-results.css`.
- Результатный слой в `masterkit-parts-results.css` уже получает многие цвета, типографику, borders, spacing и motion через `--mk-*`.

### Подтверждённые проблемы

1. **P1 — inline CSS дублирует токены и переопределяет page result contract.** В `masterkit-parts-catalog.html:89–130` остаются `#fdfdfd`, `#f6f6f6`, `#1c1c1f`, `#e5e5e5`, `#222`, `#b8b8b8`, `327px`, `39px`, `20px` и другие значения. Это влияет на `.item`, `.row-button`, `.details`, `.detail-specs`, `.view-all` и их responsive-варианты.
2. **P1 — локальный шрифт и типографика обходят canonical type tokens.** `masterkit-parts-catalog.html:117,212,423` используют raw `font-family: 'Stapel Variable'` и raw font sizes/weights вместо `--mk-font-*`, `--mk-type-*`, `--mk-weight-*`.
3. **P2 — локальные `:root`-переменные (`--red`, `--ink`, `--rule`, `--page-gutter`, `--grid-gutter`) создают второй token namespace.** Они должны быть либо удалены в пользу `masterkit-tokens.css`, либо явно переведены в documented page semantic tokens, если значение действительно уникально.
4. **P2 — checker даёт project baseline 69% visual token coverage и 231 hardcoded visual values.** Это общий baseline, а не только эта страница; для выдачи отдельно важно, что inline `<style>` не проходит тот же per-file adoption path, что shared CSS.

### Вывод по токенам

Новые токены создавать не нужно на первом шаге. Сначала нужно вынести result-row CSS из inline-стиля, заменить его на уже существующие `--mk-color-*`, `--mk-space-*`, `--mk-type-*`, `--mk-border-*`, `--mk-radius-*`, `--mk-font-*` и только после этого оценивать реальные недостающие semantic tokens.

## 2. Component coverage audit

| Зона | Текущая реализация | Статус |
|---|---|---|
| Header | `.mk-topbar` и shared header JS/CSS | canonical |
| Search L | `.search-line` + `.search-input` + `data-mk-search-size="l"` | canonical |
| Search mode | `.search-mode-tag` в tablist | canonical/shared state |
| Catalog tabs | `.tabs` и generated tab buttons | shared pattern, но нужно проверить полный contract |
| Result row | `.item`, `.row-button`, `.row-title`, `.sku-cell`, `.specs` | page-specific composition |
| Expanded result | `.details`, `.detail-main`, `.fit-panel`, `.detail-specs` | page-specific disclosure composition |
| Compatibility dialog | `.compat-dialog`, `.compat-modal`, `.compat-search-line`, `.compat-table` | shared catalog dialog contract |
| Vehicle bar | legacy markup exists, hidden by result-page CSS | legacy/dead surface |

### Компонентные проблемы

1. **P1 — основная выдача не оформлена как компонентный контракт.** Повторяющиеся строки имеют собственную структуру и state model, но не используют зарегистрированный `mk-*` component. На скриншоте это вся красная область `Gap: page-specific result rows`.
2. **P1 — раскрытая строка является параллельной disclosure-реализацией.** Она управляется логикой `masterkit-catalog.js` и классами `.item.is-open`/`.expand-shell`, а не общим `mk-disclosure` contract. Это допустимо только как явно задокументированный catalog-result variant; сейчас такого варианта в component registry нет.
3. **P2 — `.compat-table` — отдельная catalog-specific таблица.** Она семантически настоящая, но её базовый table contract не объединён с `mk-table`, который уже появился на странице дилеров. Нужно решить, является ли compatibility table самостоятельным вариантом или вторым consumer общего `mk-table`.
4. **P2 — `.view-all`, `.collapse-button`, `.fit-entry` имеют локальные button/control contracts.** Их нужно либо привязать к существующим button/disclosure primitives, либо зарегистрировать как `Catalog result + Variant`, не смешивая классы по внешнему сходству.

## 3. Responsive и состояния

- **Desktop 1440:** результатная сетка читается, три смысловые области строки сохраняются; sticky search и tabs остаются на верхней направляющей.
- **Tablet 768:** требуется отдельная проверка длинных названий и колонок в раскрытой строке; это зона риска из-за page-specific `grid-template-columns`.
- **Mobile 390:** строки перестраиваются в компактную композицию, overflow не обнаружен; при этом SKU, характеристики и product title остаются частью локального layout contract.
- **Default:** pass по визуальной загрузке страницы.
- **Open row:** pass по видимости и увеличению строки; state model остаётся page-specific.
- **Compatibility dialog/table:** в этот снимок не включалась как открытое состояние; нужен отдельный state pass (open, focus entry, table expanded, Escape, overlay close).

## 4. Рекомендуемый порядок исправлений

1. Вынести inline result CSS из `masterkit-parts-catalog.html` в отдельный page/result stylesheet и удалить дублирующие legacy-блоки.
2. Привязать цвета, spacing, type, borders, radii и control geometry к существующим `--mk-*`; новые semantic tokens добавлять только после проверки, что шкала действительно не покрывает значение.
3. Описать canonical `mk-catalog-result` с вариантами `default` и `expanded` либо доказать, что существующий catalog component уже является source of truth.
4. Синхронизировать раскрытие result row с общим disclosure contract, сохранив catalog-specific layout только в variant-слое.
5. Повторить token/component audit и отдельно снять dialog/table states.

## Проверки

- `node masterkit-consistency-check.mjs --report-only` — выполнен; project-level baseline: 69% visual token coverage, 231 hardcoded visual values, 2 нарушения adoption gate.
- Desktop/tablet/mobile screenshots — сняты с локальной страницы; горизонтального overflow не обнаружено.
- Homepage не входила в scope и не изменялась.
