# Передача фронтенда MasterKit

Для запуска используйте Node.js 24 и команды из [README](../README.md). Стандартная сборка использует демонстрационные данные. Карта публичных URL и исходных файлов находится в [манифесте](../config/site-manifest.json). В Vercel публикуется результат сборки из `dist/`.

## Где искать код

| Сценарий | Основные файлы |
| --- | --- |
| Поиск в каталоге и меню | [Контроллер каталога](../src/presentation/pages/catalog/group-search.js), [поиск в меню](../src/presentation/pages/catalog/search.js), [общие подсказки по автомобилю и двигателю](../src/presentation/components/vehicle-suggestion-views.js) |
| Выдача деталей | [Контроллер выдачи](../src/presentation/pages/catalog/parts-results.js), [раскрытие строк](../src/presentation/pages/catalog/parts-result-accordion.js), [список применимости в строке](../src/presentation/pages/catalog/parts-fit-list.js), [модальное окно совместимости](../src/presentation/pages/catalog/parts-compatibility-dialog.js) |
| Плиточный каталог | [Страница каталога](../src/presentation/pages/catalog/groups.js), [расчёт сетки](../src/presentation/pages/catalog/group-layout.js), [взаимодействие с плиткой](../src/presentation/pages/catalog/tile-actions.js) |
| Где купить | [Фильтры и список](../src/presentation/pages/dealers.js), [карта](../src/presentation/pages/dealers/map.js) |
| Новости | [Контроллер страниц](../src/presentation/pages/news.js), [сервис](../src/application/news/news-service.js) |

Шаблоны находятся в `src/presentation/templates/`, стили в `src/presentation/styles/`, ассеты в `public/`. Корневые файлы главной и старые точки входа используются действующими URL. Четыре страницы из `examples/` входят в development-сборку для проверки компонентов. В `.design/` находятся правила и материалы визуальной проверки. `output/` — локальный архив, исключённый из Git и сборки.

## Источники данных

| Сценарий | Источник по умолчанию | Подключение |
| --- | --- | --- |
| Детали, применимость и подсказки | Моковые репозитории | HTTP-флаг `catalog`. Текущий контракт требует согласованного снимка, а объём снимка следует проверять на реальных данных. |
| Дилеры и партнёры | Моковый справочник | HTTP-флаг `dealers`. Точки карты используют координаты из выбранного источника. |
| Публичные новости | Начальные данные и правки текущего браузера | HTTP-флаг `news` подключает чтение списка и статей. |
| Редакторы новостей и плиток | `localStorage` | Нужны серверные операции, права редакторов, хранение медиа и обработка конфликтов. |
| Контент плиточного каталога | Начальные данные и правки текущего браузера | Источник выбирается в [catalog-content.js](../src/bootstrap/catalog-content.js). Серверный адаптер и контракт нужно согласовать отдельно. |
| Формы | Демонстрационный ответ | HTTP-флаг `forms` подключает формы, проходящие через общий сервис. Собственная подписка главной остаётся отдельной интеграцией. |

Флаги, поля и ошибки описаны в [контракте HTTP](API-INTEGRATION.md). Тестовый шлюз проверяет этот контракт в браузере. После появления backend повторите сценарии с его данными и настройками доступа на staging.

## Проверки

```sh
npm ci
npm test
npm run build
npm run check
npm run test:browser
```

Для браузерных проверок установите Chromium через `npx playwright install chromium`. Отдельный прогон с тестовым HTTP-шлюзом описан в [контракте HTTP](API-INTEGRATION.md). Строгая проверка `npm run consistency` фиксирует накопленный долг CSS, включая токены и правила с `!important`.

Акт дефектовки в `public/assets/documents/` — PDF-копия опубликованной [на странице гарантии MasterKit](https://masterkit.it/warranty) формы.
