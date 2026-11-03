# MASTERKIT — карта поиска и переходов

Дата: 25.10.2026

## Целевой flow

```text
Главная / header / каталог групп
              │
              ▼
      Общая строка поиска L/M
          ┌───┴────┐
          │        │
      По детали  По автомобилю
          │        │
   Артикул/     Марка → модель
   саджесты     → модификация
          │        │
          │   Страница результатов
          │   с группами-аккордеонами
          │        │
          └───┬────┘
              ▼
       Единый popup детали
              │
              ▼
       Таблица совместимых авто
              │
              ▼
          Где купить
```

## Реальная карта текущего кода

| Уровень | Файл | Что сейчас работает | Статус |
|---|---|---|---|
| Вход с главной | `masterkit-home.html` | В header есть ссылка на `catalog-groups.third.html#catalog-search`; отдельного активного input в hero нет | Нужно подтвердить, нужен ли embedded input на главной |
| Header на системных страницах | `masterkit-header.css` + markup страниц | Есть canonical-looking `site-header` и ссылка `site-search`, но разные страницы ведут в разные поисковые реализации | Свести target href и markup |
| Поиск по детали | `catalog-search.html` + `catalog-search.js` | Саджесты артикулов, группировка по товарным группам, выбор артикула, `openDetailModal()` | Самая близкая база для ветки A |
| Popup детали из поиска | `catalog-search.html` + `catalog-search.js` | `#compat-dialog`, фото/название/характеристики, поиск по авто, summary/table compatibility | Рабочая реализация, но отдельная от popup каталога |
| Поиск по автомобилю, inline-эксперимент | `catalog-groups.third.html` | Режимы «По машине», «По детали», «По двигателю», демонстрационные шаги brand/model/modification | Визуальный эксперимент; не подключён к реальному result flow |
| Поиск по автомобилю, отдельный прототип | `masterkit-search.html` | Реальные состояния `carQuery`, `vehicleId`, выбор конфигурации, переход в `catalog()` | Полезная логика, но отдельные стили, data model и detail view |
| Страница результатов автомобиля | `masterkit-parts-catalog.html` + `masterkit-catalog.js` | Header/sticky context выбранного авто, tabs, группы товаров, раскрытие строк, fit search, load more | База ветки B после выбора модификации |
| Popup/таблица из результата | `masterkit-parts-catalog.html` + `masterkit-catalog.js` | `#compat-dialog` открывается по «Все модели» внутри раскрытой строки; таблица строится из `masterkit-applicability-data.js` | Нужно привести к единому popup детали |
| Данные товаров | `masterkit-catalog-data.js` | Группы, категории, товары, характеристики, `fits` | Основной источник для result catalog |
| Данные применимости | `masterkit-applicability-data.js` | Табличные строки совместимости по SKU | Основной источник для compatibility table |
| Search demo data | inline JS в `catalog-groups.third.html` и `masterkit-search.html` | Повторяющиеся демонстрационные марки, модели, модификации и товары | Заменить или адаптировать к shared data layer |

## Что переиспользуем

### Ветка A — по детали

Переиспользуем из `catalog-search.js`:

- определение режима и нормализацию запроса;
- получение и группировку suggestion items;
- саджесты с товарной группой, изображением и артикулом;
- `openDetailModal()`;
- поиск и раскрытие таблицы совместимости;
- передачу строки совместимости в каталог через query parameters, если этот переход нужен.

Нужно заменить только слой данных и навигации там, где сейчас используются proxy/demo endpoints.

### Ветка B — по автомобилю

Переиспользуем из `masterkit-search.html`:

- состояния `carQuery`, `vehicleId`, фильтров и выбора конфигурации;
- логику подтверждения модификации;
- идею сохранения выбранного автомобиля в контексте.

Переиспользуем из `masterkit-parts-catalog.html` / `masterkit-catalog.js`:

- tabs товарных направлений;
- аккордеоны/раскрытие групп и строк;
- `masterkit-catalog-data.js`;
- `masterkit-applicability-data.js`;
- visual treatment результата и sticky vehicle context.

## Что нельзя оставлять параллельно

- Два разных popup markup для одной детали.
- Две независимые таблицы совместимости.
- Inline mock search flow в `catalog-groups.third.html` и отдельный search state в `masterkit-search.html` после подключения real flow.
- Разные названия одного и того же режима поиска.
- Переходы header на разные поисковые страницы без явного продуктового решения.
- Demo-данные в ветке, которая заявлена как реальный результат поиска.

## Ограничение по адаптивности

Вся поисковая оболочка, результаты и popup должны перестраиваться fluid-образом. Не решать проблемы отдельных ширин фиксированными пиксельными координатами, ручным position-offset или pixel-perfect grid placement. Для responsive-поведения использовать shared tokens, `minmax()`, `clamp()`, flex/grid reflow, intrinsic sizing и смысловое изменение структуры.

## Каноническая целевая ответственность файлов

- `catalog-search.html` / `catalog-search.js` — общая search shell и ветка A.
- `masterkit-search.html` — либо становится vehicle-entry shell для ветки B, либо его логика переносится в shared search layer; не оставлять второй самостоятельный продуктовый поиск.
- `masterkit-parts-catalog.html` / `masterkit-catalog.js` — страница результатов после выбранной модификации.
- `masterkit-catalog-data.js` — товары и группы.
- `masterkit-applicability-data.js` — совместимость.
- Shared detail dialog — один markup/contract, вызываемый обеими ветками.

## Следующий вертикальный срез

### Уже исправлено в текущем срезе

- Popup из `catalog-search.html` выбирает compatibility rows по активному SKU.
- Счётчик автомобилей больше не захардкожен и меняется вместе с фильтром.
- Для артикула без применимости показывается честное empty state.
- После закрытия popup фокус возвращается в search input или активный саджест, если он ещё присутствует в DOM.

Ветка A до конца:

1. Ввести тестовый артикул в строку из `catalog-search.html`.
2. Увидеть саджесты с группой и артикулом.
3. Выбрать артикул.
4. Открыть единый popup детали.
5. Найти автомобиль в таблице совместимости.
6. Закрыть popup с возвратом фокуса на выбранный саджест.

После этого тот же popup подключается к строке товара в ветке B.
