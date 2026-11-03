# MASTERKIT — «Где купить»: аудит и граница данных

## Объём

Проверена и обновлена только страница `masterkit-dealers.html` и её page-level зависимости:

- `masterkit-dealers.css`
- `masterkit-dealers.js`

Не изменялись `catalog-search.js`, `masterkit-catalog.js`, общие токены и `TASKS.md`.

## Что было в исходной версии

- Поиск был только визуальным заголовком без input и без состояния запроса.
- Региональные фильтры были ссылками на `#` и не меняли список.
- Карта и список содержали пять повторяющихся карточек одного партнёра.
- Ссылки сайтов и marketplace-карточек не имели подтверждённого destination.
- Не было отдельного no-results state и понятного empty/data state.
- Мобильная вёрстка наследовала общие правила, но не учитывала новый search flow и CTA.

## Что теперь реализовано

- Page-level search по городу, региону, имени и домену партнёра.
- Фильтр по регионам с доступным количеством точек.
- Синхронное обновление карты и списка.
- Empty/no-results state с действиями «Сбросить фильтры» и «Связаться с нами».
- Возврат к списку через CTA под картой.
- Видимая пометка демонстрационного слоя карты и demo-данных.
- Отдельный marketplace state без выдуманных внешних ссылок: «Ссылка готовится».
- Мобильные состояния для 320–760px: горизонтальный скролл регионов, двухколоночная карточка списка, полноширинный CTA.

## Data boundary

Текущий массив `demoDealers` в `masterkit-dealers.js` намеренно содержит один существующий demo-record из исходной страницы:

```js
{ name: 'АвтоСпутник', city: 'Москва', region: 'Центральный', website: 'admikado.com', source: 'demo' }
```

Он не является подтверждённым реестром продавцов. Перед production-публикацией необходимо заменить его на источник с подтверждёнными:

- названием продавца;
- городом и регионом;
- сайтом/контактом;
- координатами для карты;
- статусом доступности и датой обновления.

До этого карта остаётся визуальным demo-layer, а marketplace-карточки не ведут на непроверенные адреса.

## QA matrix

- Desktop: search, clear, region tab, no-results, list CTA, contact CTA.
- Tablet: 4-column directory rails, search remains readable, marketplace cards preserve hierarchy.
- Mobile: 320px minimum, search does not overflow, region tabs scroll horizontally, rows stack, CTA buttons become full width.
- Accessibility: semantic search form, labelled input, live status, `role=tablist`/`aria-selected`, keyboard-focusable buttons and links.
- Regression boundary: shared catalog scripts and shared tokens are untouched.
