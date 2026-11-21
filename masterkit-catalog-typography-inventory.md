# Каталог — актуальный реестр типографических контрактов

Срез текущего состояния каталоговых CSS после удаления дублирующего popup-блока, переноса базовой типографии контейнера в общий `masterkit-typography.css` и привязки popup-разметки к семантическим классам. Всего: **280** уникальных локальных контрактов. Локальные `letter-spacing` отсутствуют.

## Общие объявления и исключения без дублей

| Свойство | Значение | Селекторы |
|---|---|---|
| `font-family` | `var(--mk-font-display)` | `.compat-search input`, `.compat-title`, `.heading h1`, `.hero-search-title`, `.machine-configurations-modification`, `.view-cards .item:not(.is-open) .sku-small` |
| `font-weight` | `var(--mk-weight-medium)` | `.compat-summary-brand`, `.compat-summary-model`, `.compat-summary-modification`, `.compat-title`, `.search-eyebrow`, `.search-product p` |
| `font` | `var(--mk-weight-medium) var(--mk-type-body-size)/var(--mk-type-body-line) var(--mk-font-body)` | `.machine-configurations-cell`, `.search-suggestion-code`, `.search-suggestion-group`, `.search-suggestions-note` |
| `font` | `var(--mk-weight-medium) var(--mk-type-body-sm-size)/var(--mk-type-body-line) var(--mk-font-body)` | `.compat-description`, `.compat-empty`, `.compat-fit-count`, `.compat-header--product .compat-header-note`, `.compat-header--product .compat-specs`, `.compat-header-aside`, `.compat-header-switch`, `.compat-product-tag`, `.compat-specs`, `.compat-summary-group`, `.compat-table td`, `.compat-table td,.compat-table td:first-child,.compat-table td:last-child`, `.compat-view-toggle`, `.search-suggestion-empty` |
| `font` | `var(--mk-weight-medium) var(--mk-type-heading-2-size)/var(--mk-type-heading-2-line) var(--mk-font-display)` | `.compat-close`, `.compat-header--product .compat-description`, `.compat-title`, `.machine-suggestion-option`, `.search-option` |
| `font` | `var(--mk-weight-medium) var(--mk-type-input-size)/var(--mk-type-input-line) var(--mk-font-display)` | `.compat-header--product .compat-description`, `.compat-header--product .compat-title`, `.compat-search input`, `body.search-page-shell .search-input, body.search-page-shell .search-input-placeholder, body.search-page-shell .search-input-ghost` |

## Остальные локальные типографические контракты

| Файл | Свойство | Значение | Селектор |
|---|---|---|---|
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-description` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-empty` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-fit-count` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-header--product .compat-header-note` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-header--product .compat-specs` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.compat-header--product .compat-title` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-header-aside` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-header-switch` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-hover-band span` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-product-tag` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-search-m-size)` | `.compat-search .search-input,.compat-search .search-input-placeholder,.compat-search .search-input-ghost` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-specs` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-summary-group` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-table td` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-table td,.compat-table td:first-child,.compat-table td:last-child` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.compat-title` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-view-toggle` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-size)` | `.machine-configurations-cell` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.machine-suggestion-option` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-size)` | `.search-column-label` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-eyebrow` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-input-size)` | `.search-input,.search-input-placeholder,.search-input-ghost` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-size)` | `.search-note` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-size)` | `.search-product p` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestion-code` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-suggestion-empty` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestion-group` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestion-title,.search-suggestion-code` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestions-note` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-table-cell` |
| `catalog-search-popup-v1.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-table-head .search-table-cell` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-description` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-empty` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-fit-count` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-header--product .compat-header-note` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-header--product .compat-specs` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-header-aside` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-header-switch` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-hover-band span` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-product-tag` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-specs` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-summary-group` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-table td` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-table td,.compat-table td:first-child,.compat-table td:last-child` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-table-wrap.is-years-wrapped .compat-years-value` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-view-toggle` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.machine-configurations-cell` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-column-label` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-eyebrow` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-note` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-product p` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-code` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-empty` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-group` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-title,.search-suggestion-code` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestions-note` |
| `catalog-search-popup-v1.css` | `line-height` | `var(--mk-type-body-line)` | `.search-table-cell` |
| `catalog-search-popup-v1.css` | `text-transform` | `none` | `.compat-search .search-input` |
| `catalog-search-popup-v1.css` | `text-transform` | `uppercase` | `.search-input` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-description` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-empty` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-label-size)` | `.compat-fit-count` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-label-size)` | `.compat-header--product .compat-header-note` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-label-size)` | `.compat-header--product .compat-specs` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.compat-header--product .compat-title` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-header-aside` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-label-size)` | `.compat-header-note` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-header-switch` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-label-size)` | `.compat-hover-band span` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-product-tag` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-label-size)` | `.compat-specs` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-summary-group` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-label-size)` | `.compat-table td` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-label-size)` | `.compat-table td,.compat-table td:first-child,.compat-table td:last-child` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.compat-table thead th` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.compat-title` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-view-toggle` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.machine-configurations-cell` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.machine-suggestion-option` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.search-column-label` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-eyebrow` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-input-size)` | `.search-input,.search-input-placeholder,.search-input-ghost` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.search-note` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.search-product p` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestion-code` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-suggestion-empty` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestion-group` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestion-title,.search-suggestion-code` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestions-note` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-table-cell` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-table-head .search-table-cell` |
| `catalog-search-popup-v2.css` | `font-size` | `var(--mk-type-search-m-size)` | `body.search-page-shell .compat-search .search-input, body.search-page-shell .compat-search .search-input-placeholder, body.search-page-shell .compat-search .search-input-ghost` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-description` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-empty` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-fit-count` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-group-disclosure::after` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-header--product .compat-header-note` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-header--product .compat-specs` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-header-aside` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-header-note` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-header-switch` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-hover-band span` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-product-tag` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-specs` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-summary-group` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-table td` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-table td,.compat-table td:first-child,.compat-table td:last-child` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-table thead th` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-label-line)` | `.compat-table-wrap.is-years-wrapped .compat-years-value` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-view-toggle` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.machine-configurations-cell` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-column-label` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-eyebrow` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-note` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-product p` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-code` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-empty` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-group` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-title,.search-suggestion-code` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestions-note` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-body-line)` | `.search-table-cell` |
| `catalog-search-popup-v2.css` | `line-height` | `var(--mk-type-search-m-line)` | `body.search-page-shell .compat-search .search-input, body.search-page-shell .compat-search .search-input-placeholder, body.search-page-shell .compat-search .search-input-ghost` |
| `catalog-search-popup-v2.css` | `text-transform` | `none` | `.compat-search .search-input` |
| `catalog-search-popup-v2.css` | `text-transform` | `uppercase` | `.search-input` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-description` |
| `catalog-search.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.compat-header--product .compat-title` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-hover-band span` |
| `catalog-search.css` | `font-size` | `var(--mk-type-search-m-size)` | `.compat-search .search-input,.compat-search .search-input-placeholder,.compat-search .search-input-ghost` |
| `catalog-search.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.compat-title` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-view-toggle` |
| `catalog-search.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.machine-suggestion-option` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-size)` | `.search-column-label` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-eyebrow` |
| `catalog-search.css` | `font-size` | `var(--mk-type-input-size)` | `.search-input,.search-input-placeholder,.search-input-ghost` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-size)` | `.search-note` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-size)` | `.search-product p` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-size)` | `.search-suggestion-title,.search-suggestion-code` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-table-cell` |
| `catalog-search.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.search-table-head .search-table-cell` |
| `catalog-search.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-hover-band span` |
| `catalog-search.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-table-wrap.is-years-wrapped .compat-years-value` |
| `catalog-search.css` | `line-height` | `var(--mk-type-body-line)` | `.search-column-label` |
| `catalog-search.css` | `line-height` | `var(--mk-type-body-line)` | `.search-eyebrow` |
| `catalog-search.css` | `line-height` | `var(--mk-type-body-line)` | `.search-note` |
| `catalog-search.css` | `line-height` | `var(--mk-type-body-line)` | `.search-product p` |
| `catalog-search.css` | `line-height` | `var(--mk-type-body-line)` | `.search-suggestion-title,.search-suggestion-code` |
| `catalog-search.css` | `line-height` | `var(--mk-type-body-line)` | `.search-table-cell` |
| `catalog-search.css` | `text-transform` | `none` | `.compat-search .search-input` |
| `catalog-search.css` | `text-transform` | `uppercase` | `.search-input` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-icon-size)` | `.collapse-button` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-icon-size)` | `.collapse-icon` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.compat-close` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-size)` | `.compat-description` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-description` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-size)` | `.compat-empty` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-hover-band span` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-3-size)` | `.compat-search input` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-input-size)` | `.compat-search input` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-icon-size)` | `.compat-search-icon` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-summary-group` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-table td` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-table td,.compat-table td:first-child,.compat-table td:last-child` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-table td::before` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-table tr::before` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.compat-title` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.compat-view-toggle` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.detail-specs` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.fit-empty` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.fit-list` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.fit-search` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.fit-status` |
| `masterkit-catalog-results.css` | `font-size` | `clamp(34px,3.4vw,48px)` | `.heading h1` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-1-size)` | `.heading h1` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.heading h1 sup` |
| `masterkit-catalog-results.css` | `font-size` | `clamp(24px,6vw,36px)` | `.hero-search-title` |
| `masterkit-catalog-results.css` | `font-size` | `clamp(30px,3.3vw,48px)` | `.hero-search-title` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-1-size)` | `.hero-search-title` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.image-missing` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.load-more-button` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.product-heading small` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.product-heading strong` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.right .item.is-open .sku-cell .sku-large` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.row-button` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.row-button .specs` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-size)` | `.row-button .specs:after` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-size)` | `.site-language` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.site-language` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-size)` | `.site-nav` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.site-nav` |
| `masterkit-catalog-results.css` | `font-size` | `0` | `.site-search` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-size)` | `.site-search` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-2-size)` | `.sku-large` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.sticky-search-link` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.sticky-search-reset` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-3-size)` | `.sticky-search-selection` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.tab` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.tab,.view-option,.heading h1 sup,.row-button,.row-button .specs, .view-cards .item:not(.is-open) .row-title, .view-cards .item:not(.is-open) .specs` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.vehicle-bar` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.vehicle-bar button` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.view-all` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.view-cards .item:not(.is-open) .row-title` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.view-cards .item:not(.is-open) .row-title,.view-cards .item:not(.is-open) .specs` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-3-size)` | `.view-cards .item:not(.is-open) .sku-small` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.view-cards .item:not(.is-open) .specs` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.view-cards .item.is-open .row-button .specs` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `.view-option` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-size)` | `body` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-heading-1-size)` | `h1` |
| `masterkit-catalog-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `h1 sup` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.collapse-button` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.collapse-icon` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-close` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-description` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-hover-band span` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-search-icon` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-summary-group` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-table td` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-table tr::before` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-heading-2-line)` | `.compat-title` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.compat-view-toggle` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.detail-specs` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.fit-list` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-heading-3-line)` | `.fit-list` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.fit-status` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-heading-1-line)` | `.heading h1` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.heading h1 sup` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.hero-search-title` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.load-more-button` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.product-heading small` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-heading-2-line)` | `.product-heading strong` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-input-line)` | `.right .item.is-open .sku-cell .sku-large` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.row-button` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.row-button .specs` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.site-language` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.site-nav` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.site-search` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-input-line)` | `.sku-large` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.sticky-search-link` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.sticky-search-selection` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.tab` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.tab` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.vehicle-bar` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.view-cards .item:not(.is-open) .row-title` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.view-cards .item:not(.is-open) .row-title,.view-cards .item:not(.is-open) .specs` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.view-cards .item:not(.is-open) .sku-small` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.view-cards .item:not(.is-open) .specs` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `.view-option` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-heading-1-line)` | `h1` |
| `masterkit-catalog-results.css` | `line-height` | `var(--mk-type-body-line)` | `h1 sup` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `body.parts-catalog-page .catalog .load-more-button.search-mode-tag` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-sm-size)` | `body.parts-catalog-page .catalog .right .fit-panel, body.parts-catalog-page .catalog .right .fit-list, body.parts-catalog-page .catalog .right .fit-empty, body.parts-catalog-page .catalog .right .detail-specs` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-size)` | `body.parts-catalog-page .catalog .right .row-button` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-size)` | `body.parts-catalog-page .catalog .right .row-button .specs` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-size)` | `body.parts-catalog-page .catalog .right .row-title, body.parts-catalog-page .catalog .right .row-title .product-name, body.parts-catalog-page .catalog .right .sku-cell .sku-small` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-size)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .detail-product .product-name` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-size)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .detail-spec-summary p` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-heading-3-size)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .fit-status-mark` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-size)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .fit-status-mobile` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-size)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .product-quality-note` |
| `masterkit-parts-results.css` | `font-size` | `var(--mk-type-body-size)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .row-button .row-disclosure` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .load-more-button.search-mode-tag` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right .fit-panel, body.parts-catalog-page .catalog .right .fit-list, body.parts-catalog-page .catalog .right .fit-empty, body.parts-catalog-page .catalog .right .detail-specs` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right .row-button` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right .row-button .specs` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right .row-title, body.parts-catalog-page .catalog .right .row-title .product-name, body.parts-catalog-page .catalog .right .sku-cell .sku-small` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .detail-product .product-name` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .detail-spec-summary p` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-heading-3-line)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .fit-status-mark` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .fit-status-mobile` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .product-quality-note` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .row-button .row-disclosure` |
| `masterkit-parts-results.css` | `line-height` | `var(--mk-type-body-line)` | `body.parts-catalog-page .catalog .right:not(.view-cards) .row-button .row-disclosure::after` |
