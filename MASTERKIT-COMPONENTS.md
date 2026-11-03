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

Варианты: `mk-card--news`, `mk-card--product`, `mk-card--contact`. Компонент не задаёт место в сетке; это делает родитель.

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

## Выбор автомобиля

`mk-vehicle-picker` описывает двухколоночный сценарий «Марка / Модель». Скролл-области сохраняют свою геометрию при выборе марки, выбранная марка сохраняется в видимой позиции, а конфигурации появляются через тот же transition-контракт, что и саджесты.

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

## Правила

- Новые повторяющиеся элементы создаются через `mk-*`, а не копированием CSS в странице.
- Цвета, размеры шрифта, отступы, радиусы и высоты берутся только из `masterkit-tokens.css`.
- Не использовать `!important`, инлайн-стили для компонентов и синтетические начертания.
- Компонентные стили подключаются один раз до page/system CSS; модификатор страницы может менять только раскладку.
- Любой интерактивный компонент обязан иметь клавиатурный фокус, понятное имя и видимое `focus-visible` состояние.
