# MasterKit — типографика страницы «О компании»

## Заголовки

- `.page-hero h1` — `--mk-font-display`, `--mk-type-heading-1-size: clamp(2rem, 5vw, 4.5rem)`, `--mk-type-heading-1-line: .85`, `--mk-weight-medium`
- `.display-title` — `--mk-font-display`, `--mk-type-heading-2-size: clamp(1.8rem, 3vw, 3rem)`, `--mk-type-heading-2-line: .9`, `--mk-weight-medium`
- `.partner-card strong`, `.contact-card h3`, `.contact-info` — `--mk-font-display`, `--mk-type-heading-3-size: clamp(1.25rem, 3.2vw, 1.5rem)`, `--mk-type-heading-3-line: 1.05`, `--mk-weight-medium`
- `.mk-details > summary` — `--mk-font-body`, `--mk-type-heading-3-size: clamp(1.25rem, 3.2vw, 1.5rem)`, `--mk-type-heading-3-line: 1.05`, `--mk-weight-medium`

## Основной текст

- `.body`, `.consent.body`, `.mk-details .body`, `.partner-card p`, `.contact-card p` — `--mk-type-body-size: clamp(.8125rem, .95vw, .9375rem)`, `--mk-type-body-line: 1.2857`
- `.body.body--tight` — `--mk-type-body-size: clamp(.8125rem, .95vw, .9375rem)`, `--mk-type-body-tight-line: .9`
- `.contact-form input.body`, `.contact-form textarea.body` — `--mk-type-body-size: clamp(.8125rem, .95vw, .9375rem)`, `--mk-type-body-line: 1.2857`
- `.submit` — `--mk-type-body-sm-size: clamp(.8125rem, .9vw, .875rem)`, `--mk-type-body-line: 1.2857`, `--mk-font-body`, `--mk-weight-body`

## Labels и навигационные элементы

- `.stat-label`, `.mk-stat__label`, `.numbers-label h2` — `--mk-type-body-size: clamp(.8125rem, .95vw, .9375rem)`, `--mk-type-body-tight-line: .9`, `--mk-weight-medium`
- `.mk-tag`, `.region-tag` — `--mk-font-body`, `--mk-type-body-sm-size: clamp(.8125rem, .9vw, .875rem)`, `--mk-type-body-line: 1.2857`, `--mk-weight-medium`, `--mk-tag-letter-spacing`
- `.mk-button`, `.mk-button--primary`, `.submit` — `--mk-font-body`, `--mk-type-body-size: clamp(.8125rem, .95vw, .9375rem)`, `--mk-type-body-line: 1.2857`, `--mk-weight-medium`

## Цифры

- `.stat-number`, `.mk-stat__number` — `--mk-font-display`, `--mk-type-stat-number-size: clamp(4rem, 6.55vw, 5.875rem)`, `--mk-type-stat-number-line: .89`, `--mk-weight-medium`

## Общий наследуемый контракт

- `body.about-page` — `--mk-font-body`, `--mk-weight-body`
- `button`, `input`, `textarea` — `font: inherit` от `body.about-page`
