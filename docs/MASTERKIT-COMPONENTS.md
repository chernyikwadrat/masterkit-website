# MasterKit component system

Повторяющиеся элементы сайта используют единый API `mk-*`. Компонент отвечает за свою геометрию, типографику, цвета, состояния и доступность; страница отвечает только за раскладку через контейнер или модификатор.

## Кнопка

```html
<a class="mk-button mk-button--primary" href="/catalog">Найти <span aria-hidden="true">→</span></a>
<button class="mk-button mk-button--dark" type="button">Отправить</button>
<a class="mk-button mk-button--ghost mk-button--sm" href="#details">Подробнее</a>
```

Варианты: `mk-button--primary`, `mk-button--dark`, `mk-button--ghost`, `mk-button--sm`. Состояния: default, hover, focus-visible, disabled/`aria-disabled="true"`. Для действия используется `button`, для перехода — `a`.

## Тег

```html
<a class="mk-tag mk-tag--active" href="#engine">Engine Parts</a>
<button class="mk-tag" type="button">Cooling System</button>
```

Тег не заменяет кнопку или ссылку: он только фильтрует или переводит в раздел. Активное состояние задаётся `mk-tag--active`.

Каталог использует размерный page-вариант `mk-tag mk-tag--catalog` для sticky-навигации категорий; `.tab` остаётся только layout-hook для существующей scroll-логики.

## Карточка

```html
<article class="mk-card mk-card--news">
  <img class="mk-card__media" src="assets/news.png" alt="">
  <div class="mk-card__body">
    <h3 class="mk-card__title">Заголовок новости</h3>
    <span class="mk-card__meta">24.05.2026</span>
  </div>
</article>
```

Варианты: `mk-card--news`, `mk-card--product`, `mk-card--contact`. Page-specific классы вроде `partner-card` и `contact-card` могут добавлять только раскладку и контентный контракт поверх `mk-card`; компонент не задаёт место в сетке, это делает родитель.

## Каталожная карточка

```html
<article class="mk-card mk-catalog-card tile tile--m-horizontal">
  <div class="tile-visual">…</div>
  <div class="tile-copy"><p class="tile-name">Диск тормозной</p></div>
  <div class="mk-card__description tile-description-panel" role="region" aria-hidden="true">
    <h2>Диск тормозной</h2>
    <p>Описание детали и её назначения.</p>
  </div>
</article>
```

Размеры `S`, `M` и `L` задаются layout-модификаторами каталога (`tile--m-*`, `tile--l`); компонент отвечает за базовую геометрию, название, описание и состояния, а сетка — за span и адаптивное размещение.

Состояния: default, hover, focus-visible, description-open, reduced-motion. Для маленькой карточки disclosure намеренно отсутствует.

## Панель описания карточки

`mk-card__description` — выезжающая панель карточки. Триггер использует класс `mk-card__disclosure`, текст переключается между «Подробнее» и «Закрыть», а панель связана с ним через `aria-controls` и `aria-hidden`.

## Поиск

Поиск использует один контракт для вариантов L и M:

```html
  <form class="mk-catalog-search">
  <div class="mk-catalog-search__field search-line" data-mk-search-size="l">…</div>
  <section class="mk-search-suggestions search-suggestions">…</section>
</form>
```

Размер меняется только через `data-mk-search-size`; markup, focus/line behavior, ghost text, loading, empty state, suggestions and keyboard interaction remain shared.

Саджесты используют общий слой `mk-search-suggestion-*`: `mk-search-suggestion-list` содержит группы, `mk-search-suggestion-row` — строку с `__media`, `__title` и `__code`. Для сценария «по машине» `mk-vehicle-picker__option` описывает выбор марки/модели, а конфигурации используют `mk-search-configurations` с `__row` и `__cell`. Старые `search-*` и `machine-*` классы остаются layout/interaction hooks и не являются вторым компонентным контрактом.

## Хедер и основная навигация

```html
<header class="mk-topbar">
  <div class="mk-brand">…</div>
  <nav class="mk-nav" aria-label="Основная навигация">…</nav>
  <a class="mk-search" href="catalog-search.html">…</a>
</header>
```

`mk-topbar` — единый закрытый хедер для всех страниц. По умолчанию он использует тёмный текст и красные язык/поиск на белой поверхности; модификатор `on-dark` — белый вариант поверх изображения. У ссылок `mk-nav` нет декоративных шевронов или значков. На ширине до 760px скрипт `masterkit-header.js` показывает сокращённый знак, заменяет ссылки кнопкой меню и открывает их в доступном mobile-menu; `Escape`, повторный клик и переход по ссылке закрывают меню.

На desktop `masterkit-links.js` добавляет ссылкам основной навигации композицию `mk-tag mk-tag--header`: фон появляется только при hover, focus или открытом разделе. Тот же скрипт управляет одним `mk-mega-menu`, вложенным в `mk-topbar`: панель скроллится вместе с хедером, сохраняет общую высоту `--mk-header-menu-height` и раскрывается через mask-reveal прямоугольника без opacity-fade. Открытие и закрытие используют токены задержки, поэтому между тегом и панелью нет мигания. «О компании», «Где купить» и «Гарантия» используют ссылочный вариант с красным hover и стрелкой у крупного текста; «Продукция» использует `mk-card-carousel` из восьми уже существующих разделов каталога, по четыре карточки в viewport.

## Шапка страницы

```html
<div class="mk-page-header page-hero" id="about">
  <h1>О компании</h1>
  <nav class="section-tags" aria-label="Разделы страницы">…</nav>
</div>
```

`mk-page-header` — компонент верхней шапки внутренней страницы: заголовок слева и навигация по разделам справа, выровненные по нижней базовой линии. `page-hero` отвечает только за раскладку конкретной страницы; типографика заголовка и `mk-tag` остаются общими компонентными контрактами. Вариант `mk-page-header--on-image` использует тот же компонентный контракт на изображении и переключает контраст заголовка на белый; `hero-image` при этом остаётся page-specific слоем фотографии, оверлея и позиционирования.

## Универсальный текстовый блок

`mk-copy-block` — универсальный компонент для повторяющихся текстовых групп: заголовок/лейбл, описание и связанные пункты. Варианты раскладки задаются модификаторами `mk-copy-block--intro` и `mk-copy-block--facts`; это один контракт, а не отдельные page-specific компоненты.

## Выбор автомобиля

`mk-vehicle-picker` описывает двухколоночный сценарий «Марка / Модель». Скролл-области сохраняют свою геометрию при выборе марки, выбранная марка сохраняется в видимой позиции, а конфигурации появляются через тот же transition-контракт, что и саджесты.

## Таблица данных

`mk-table` — общий семантический компонент для табличных данных: `table` с `caption`, `thead`, `tbody`, `tr`, `th` и `td`. Страница задаёт только смысл колонок и их ширины; базовые borders, typography и выравнивание принадлежат компоненту. Раскрываемые подробности размещаются отдельной строкой с `colspan`, а не заменяют табличную структуру списком или набором grid-строк.

## Результат каталога

`mk-catalog-result` — строка результата поиска детали. Компонент всегда имеет одну из трёх state-вариантов: `mk-catalog-result--closed`, `mk-catalog-result--open` или `mk-catalog-result--closing`. Старые классы `.item`, `.row-button`, `.expand-shell` и `.details` сохраняются как совместимые hooks для существующей motion-логики, но новый код должен использовать `mk-catalog-result` и его анатомию.

Анатомия: `__trigger`, `__backdrop`, `__title`, `__media`, `__name`, `__sku`, `__summary`, `__details-shell`, `__details`, `__main`, `__quality-note`, `__fit`, `__specs`. В закрытом состоянии видны title/SKU/summary; в открытом добавляется detail area и меняется disclosure state; `closing` существует только на время обратной анимации и блокирует повторное действие.

Внутри строки используются переиспользуемые ячейки `mk-catalog-cell`: `mk-catalog-cell--title`, `--sku`, `--summary`, `--details`, `--specs`. Внутренние роли ячейки: `__media`, `__label`, `__value`, `__meta`, `__note`. Это не отдельные визуальные карточки: они сохраняют сетку и стили строки, но дают стабильный компонентный контракт для каждой повторяющейся части выдачи.

### Раскладка выдачи и попап совместимости

`masterkit-components.css` задаёт состояния строки и слои анимации. `masterkit-parts-results.css` задаёт раскладку выдачи, в том числе трёхколоночную раскладку отдельной страницы при ширине 651–1023 px. Встроенная выдача размещается внутри `#parts-results-shell`. Фон триггера открытой строки задаёт `--mk-catalog-result-open-trigger-background`. В мобильной выдаче его значение берётся из `--mk-color-surface-open`.

В попапе отдельной страницы `syncCompatibilitySurfaces` переключает сводку, таблицу и список аккордеонов через `hidden` и синхронизирует `aria-hidden`. При ширине до 1023 px включаются аккордеоны.

## Индикатор скролла

```html
<div class="mk-scroll-indicator mk-scroll-indicator--vertical" aria-hidden="true">
  <span class="mk-scroll-indicator__track">
    <span class="mk-scroll-indicator__thumb"></span>
  </span>
</div>
```

Горизонтальный вариант используется в карусели новинок. Цвет, inset, thumb-size и положение берутся из токенов; JavaScript меняет только CSS custom properties, отражающие реальный scroll progress.

## Карусель карточек

`mk-card-carousel` — горизонтальная коллекция карточек без вертикального overflow. `mk-card-carousel__indicator` и `mk-card-carousel__thumb` показывают положение viewport внутри коллекции.

## Cursor action

`mk-cursor-action` — фиксированная action-ссылка, которая следует за курсором, не перехватывает pointer events, выбирает свободную сторону у края viewport и скрывается при открытом описании карточки. На touch-устройствах паттерн отключается.

## Sticky navigation и идентичность секции

- `mk-sticky-nav` — навигация каталога, которая появляется только при обратном скролле после достижения первого раздела.
- `mk-section-identity` — фиксированный логотип товарной группы.
- `mk-section-identity__bar` — синхронная цветная полоса секции.

Их scroll-policy остаётся page pattern каталога, а визуальные роли и z-index должны использовать общие токены.

## Раскрывающийся блок

Поведение вынесено в `masterkit-components.js`; для нового блока подключите `MasterKitComponents.bindDisclosureGroup` с селекторами группы, элемента, триггера и панели. Триггер должен иметь `aria-expanded`, панель — `hidden` и связанный `aria-controls`. На странице это уже применяется к аккордеонам главной.

## Footer

`mk-footer` — общий каркас футера: сетка, разделитель и базовые вертикальные отступы. Страница может добавлять собственные классы только для состава контента и его раскладки.

## Правила

- Новые повторяющиеся элементы создаются через `mk-*`, а не копированием CSS в странице.
- Цвета, размеры шрифта, отступы, радиусы и высоты берутся только из `masterkit-tokens.css`.
- Не использовать `!important`, инлайн-стили для компонентов и синтетические начертания.
- Компонентные стили подключаются один раз до page/system CSS; модификатор страницы может менять только раскладку.
- Любой интерактивный компонент обязан иметь клавиатурный фокус, понятное имя и видимое `focus-visible` состояние.

## Homepage composition map

Главная собирается в три слоя. Секции отвечают за композицию и сетку, паттерны — за повторяемую группу элементов, атомы — за визуальный и интерактивный контракт.

| Слой | Канонический контракт | Текущий источник на главной |
|---|---|---|
| Atom | `mk-button`, `mk-tag`, `mk-catalog-search`, `mk-search-field`, `mk-details`, `mk-card` | `masterkit-components.css` и соответствующий JS |
| Pattern | `mk-card-grid--catalog`, catalog card, news card, stat item | `masterkit-home.html` + page layout |
| Section | `home-hero`, `home-catalog`, `home-about`, `home-club`, `home-news`, `home-cta` | `masterkit-home.html` и `masterkit-home-system.css` |

`mk-card-grid` — layout-паттерн коллекции, а не новый визуальный card-компонент: карточки внутри обязаны оставаться `mk-card` или `mk-catalog-card`. Модификатор `--catalog` сохраняет mosaic-геометрию. Новостная сетка пока остаётся page layout и будет вынесена только после сверки с сетками `masterkit-news.html`.

`mk-stat` — компонент числа и подписи. Обязательная анатомия: `.mk-stat__number` + `.mk-stat__label`. Варианты `mk-stat--feature` и `mk-stat--stacked` меняют только контекст размещения; размер, шрифт и межстрочные интервалы остаются общими. На странице «О компании» и на главной статистические блоки используют этот контракт, а page-классы сохраняют только роль layout-классов.

## Warranty page patterns

Страница «Гарантия» использует общие атомы `mk-tag`, `mk-card`, `mk-details`, `mk-details--compact`, `mk-disclosure-icon` и `mk-disclosure-panel`, а также повторяемые паттерны `mk-banner`, `mk-step` и `mk-document-group` / `mk-document-list` / `mk-document-note`. Оба раскрывающихся блока — «Гарантийный случай» и FAQ — используют единый контракт `.accordion > details.mk-details > summary + .mk-disclosure-panel`; пункты гарантийного случая используют размерный вариант `mk-details--compact`, сохраняя тот же state model. Page-specific классы `warranty-step`, `warranty-document-*` и `warranty-banner` отвечают только за композицию, размеры и контентный layout; цвета, типографика, spacing, borders и states берутся из общих компонентов и токенов.

`warranty-card` обязан иметь явный класс `mk-card`; compatibility-добавление через JavaScript сохраняется только для legacy-страниц. Иконки гарантийных accordion-блоков используют `mk-disclosure-icon` с page-specific layout-классами `warranty-benefit-icon` и `warranty-faq-icon`. Отдельный warranty-контроллер для кнопочных disclosure больше не используется: состояние, анимация, `aria-expanded` и reduced-motion принадлежат каноническому `masterkit-components.js`.

`mk-step` имеет обязательную анатомию `.mk-step__number`, `.mk-step__title` и `.mk-step__copy`; сетка и минимальная высота задаются `warranty-step`. `mk-document-group` объединяет `.mk-document-group__title` и `mk-document-list`, а `mk-document-note` используется для пояснения к списку. `mk-banner` отвечает только за общий красный notice-контракт, его положение и внешние отступы остаются у `warranty-banner`.

Секционные `home-*` классы остаются layout-слоем страницы. Их нельзя присоединять к другим секциям только по похожему внешнему виду: перед переиспользованием нужно сравнить DOM, состояния, responsive rules и scroll behavior. `mk-stat` оформлен как общий паттерн для числовых блоков; статистика главной подключена к нему без изменения собственного layout-контракта.

### Иконка компактного действия

`mk-icon-arrow` — единая стрелка для тегов «Подробнее о компании», «Ко всем новостям» и кнопки подписки. Разметка: `<span class="mk-icon-arrow" aria-hidden="true"></span>`. Единственный источник формы — `assets/figma/arrow-right.svg`, размер — `--mk-icon-small` (16 × 16 px), цвет наследуется от действия через `currentColor`. Для компактных тегов со стрелкой используется вариант `mk-tag--with-arrow` с уменьшенным межэлементным зазором. Текстовый символ стрелки и локальные переопределения размера, смещения или шрифта не используются.

### Ошибка поля подписки

`mk-field-error body` — текст обратной связи под полем, использующий существующую типографику Body и семантический цвет `--mk-color-error`. Форма подписки получает `is-invalid`, поле — `aria-invalid="true"`; текст, каретка и линия поля красные. Ошибка появляется при отправке пустого или некорректного email. Фокус или редактирование снимают ошибку и возвращают стандартный стиль. Валидная отправка сохраняет существующее действие формы.

### Карточка акции на главной

`mk-promo-card` — отдельный компонент акции в карусели главной: использует размеры, сетку, отступы и типографику существующей `home-news-card`, но сохраняет изображение на всей площади и не сжимает текстовый блок при hover/focus. Изображение `mk-promo-card__media` заполняет карточку через `object-fit: cover`; затемнение — `--mk-promo-card-overlay`, заголовок белый, описание и метаданные — `--mk-color-on-dark`. Контент первой карточки совпадает с `winter-promo` в `src/infrastructure/fixtures/news.js`. Клонированные карточки карусели сохраняют этот же контракт.

Обработчик `bindEmailValidation` из `form-feedback.js` обслуживает обе формы подписки: `.home-news-subscribe` и `.mk-site-footer__email`. Общий подвал использует тот же `mk-field-error body`, цвета ошибок и сброс при фокусе/вводе; при невалидном email отправка блокируется до вызова сервиса формы. Успешная валидация сохраняет действие соответствующей формы.

### Карточки партнёров: маркетплейсы

`partner-card + partner-card--marketplace` сохраняет структуру и текстовые роли карточки партнёра; добавляет снизу `mk-card__media partner-card__media` во всю ширину без внешних отступов. Высота фото — существующий `--mk-news-card-hover-image-height`; отступ текста до фото — `--mk-card-padding` / `--mk-card-padding-mobile`. Курсор на всей карточке — pointer, существующий красный hover сохраняется. Оптовые и розничные карточки не используют этот вариант.

На главной `.home-accordions` резервирует постоянную высоту для самого высокого раскрытого пункта. `masterkit-home.js` измеряет копию исходного компонента вне потока и удаляет её после измерения; обновляет `--mk-home-accordion-reserved-height` при изменении ширины и загрузке шрифта. Контроллер состояний и анимация остаются в `masterkit-components.js`. Переключение, быстрое переключение и закрытие всех пунктов не меняют высоту группы или положение следующей секции.
