# Артдирекшн страницы: Главная

Дата: 10.11.2026  
Scope: только согласованные шесть направлений frontend/UI-аудита.

## Роль страницы

Главная должна одновременно показать продуктовый характер MasterKit, дать вход в поиск по каталогу и провести пользователя через продуктовые группы, доверие к бренду, Master Club, новости и дилеров.

## Первичная версия аудита

Основным артефактом этого прохода считается набор поэкранных аннотированных скриншотов с короткими комментариями непосредственно возле проверяемых мест: [`home-audit-screens`](/Users/malevichnastya/Claude/Projects/.design/masterkit/home-audit-screens).

Цветовая логика: зелёный — всё хорошо, красный — проблема, жёлтый — вопрос к владельцу решения. Все подписи на изображениях — на русском. Текст ниже используется как расшифровка маркеров и техническое подтверждение наблюдений. Предыдущий общий скриншот [`masterkit-home-art-direction-primary.png`](/Users/malevichnastya/Claude/Projects/.design/masterkit/masterkit-home-art-direction-primary.png) считать черновым.

### Экраны первичного прохода

1. `01-hero.png` — hero и поиск.
2. `02-catalog.png` — product mosaic.
3. `03-about.png` — about.
4. `04-club.png` — Master Club.
5. `05-news.png` — news.
6. `06-cta-footer.png` — CTA и footer.

### Повторный проход после исправлений — 11.11.2026

- Desktop и mobile: горизонтальный overflow не обнаружен (`scrollWidth - clientWidth = 0`).
- Hero rails сохранены: desktop gutter 24 px, mobile gutter 16 px.
- CTA: расстояние от заголовка до input теперь 24 px на desktop и mobile.
- News subscribe: compact control height 40 px; input центрирован, gap текста и стрелки 8 px.
- Accordion About: строки 64 px, padding 12 px, вертикальное центрирование.
- Master Club: статусы центрированы; desktop row 32 px, mobile row 44 px, icon 16 px.
- Открытый вопрос остается только по начальному состоянию «Персональный статус» и по desktop footer.

## Оценки

| Направление | Балл | Состояние |
|---|---:|---|
| Консистентность | 3/4 | Основные header/search/tag/button/accordion patterns выглядят связанными с общей системой |
| 6-колоночная сетка | 3/4 | DEV-слой исправлен на согласованные 6 колонок; полный проход по направляющим секций остается отдельным шагом |
| Отступы и ритм | 3/4 | Основные секции собраны последовательно; явных случайных дыр в проверенных desktop-состояниях не найдено |
| Иконки | 3/4 | Search, arrow и disclosure icons в целом соразмерны тексту и имеют понятный визуальный вес |
| Вертикальные выравнивания | 3/4 | Header, search, club status и CTA визуально выровнены; требуется повторная проверка после исправления grid overlay |
| Responsive/целостность | 3/4 | В capture mobile нет горизонтального overflow; desktop footer скрыт, что создаёт отдельное структурное расхождение |

## Подтверждённые наблюдения

### Исправлено — инструмент артдирекшна

**DEV-сетка приведена к согласованной 6-колоночной системе.**

- На странице включён DEV layer через `button[aria-pressed="true"]`.
- `.mk-dev-grid` теперь использует `var(--mk-grid-columns)`.
- `masterkit-header.js` теперь создаёт 6 направляющих вместо 12.
- Fresh browser check: `columns: 6`, `gridTemplateColumns: 202px × 6`, `gap: 4px`, `padding-inline: 24px`.
- Canonical token `--mk-grid-columns` в [`masterkit-tokens.css`](/Users/malevichnastya/Claude/Projects/masterkit-tokens.css:141) остаётся источником значения `repeat(6, minmax(0, 1fr))`.

Теперь направляющие можно использовать для последовательной проверки главной и следующих страниц.

### P1 — проверить desktop footer

**Footer скрыт на desktop.**

- В браузере на desktop `.home-footer` имеет `display: none` и нулевую высоту.
- На mobile media rule возвращает ему `display: block`.
- Основное правило находится в [`masterkit-home-system.css`](/Users/malevichnastya/Claude/Projects/masterkit-home-system.css:771), mobile override — в строке 1000.

Если footer должен быть частью desktop homepage, это визуально неполный сценарий страницы. Если это намеренная desktop-версия, решение нужно зафиксировать как явный вариант.

### P2 — повторная проверка направляющих по секциям

На включённом исправленном DEV overlay визуально видно, что hero, club, news и CTA используют общие page rails, а news heading и CTA search собираются по правой части композиции. Следующий шаг — пройти направляющие по каждой секции с уже валидным 6-колоночным инструментом.

## Проверенные области

### Hero

- Заголовок имеет главный визуальный приоритет.
- Search расположен в нижней части hero и сохраняет контраст с изображением.
- Три режима поиска визуально объединены в один control group.
- Header, hero title и search держатся на общих боковых rails.

### Product mosaic

- Карточки используют единый светлый surface, изображения имеют общий visual treatment.
- Названия находятся в одинаковой нижней зоне карточек.
- CTA «Перейти в каталог» читается как следующий шаг.

### About / Club

- About heading и copy собраны в двухчастную композицию.
- **Исправлено:** у перехода «Подробнее о компании» добавлена стрелка действия; размер взят из canonical label-токена и проверен на desktop/mobile.
- Club block использует image + overlay controls + red CTA bar как самостоятельный визуальный акцент.
- **Исправлено:** стрелка в CTA «Вступить в клуб» переведена с heading-3 размера на canonical label-size; проверено на desktop и mobile.
- **Проверено:** строки accordion имеют одинаковую высоту 64 px, вертикальный padding 12 px и вертикальное центрирование; открытая панель использует нижний padding 16 px.
- **Проверено:** строки статусов Master Club вертикально центрированы; высота 32 px на desktop и 44 px на mobile, иконка 16 px.

### News

- Kicker слева и heading/form справа образуют ясную двухчастную композицию.
- Cards выстроены в единый ряд и сохраняют одинаковую структуру текста.
- **Исправлено:** текст в тег-кнопке «Ко всем новостям» подключен к canonical `.mk-tag__label`, чтобы baseline текста и стрелки совпадали.
- **Исправлено:** в кнопке «Подпишитесь на рассылку» зазор между текстом и стрелкой уменьшен с 16 px до 8 px; стрелка переведена на label-контракт и проверена на desktop/mobile.
- **Исправлено:** строка подписки переведена с 64 px на compact `button-height-sm` 40 px; email input центрирован внутри строки, чтобы убрать лишний вертикальный воздух до нижней линии.
- При включённой сетке видны общие vertical guides между heading и карточками.

### CTA

- Заголовок и dealer search образуют один финальный action block.
- Search icon и placeholder визуально связаны с input line.
- **Исправлено:** между заголовком CTA и поиском добавлен единый вертикальный ритм `space-6` — 24 px на desktop и mobile вместо 4/0 px.

## Responsive evidence

- Desktop browser: hero, club, news и CTA проверены с включённым DEV layer.
- Mobile capture: горизонтальный overflow не обнаружен; product mosaic и footer перестраиваются в узкую колонку.
- Tablet/mobile transition overlay ранее показывал риск `pointer-events: auto`; в рамках текущего артдирекшна это будет перепроверено после фикса DEV-инструмента.

## Что сохраняем

- Общий визуальный язык hero, product mosaic и club CTA.
- Единый search pattern и pill-like mode tags.
- Сдержанную палитру с красным как акцентом.
- Разделение страницы на крупные editorial-секции с ясными переходами.

## Следующий шаг

1. Повторить grid pass главной по hero, product mosaic, about, club, news, CTA и footer.
2. Зафиксировать решение по desktop footer.
3. После этого перейти к каталогу групп.

## Evidence

- Primary screen-by-screen captures: [`home-audit-screens`](/Users/malevichnastya/Claude/Projects/.design/masterkit/home-audit-screens).
- Локальная страница: `http://127.0.0.1:4173/masterkit-home.html`.
- Базовый capture: `/private/tmp/masterkit-visual-run/home-desktop.png`, `/private/tmp/masterkit-visual-run/home-tablet.png`, `/private/tmp/masterkit-visual-run/home-mobile.png`.
- Live browser states: initial hero, DEV grid on, club scroll state, news/CTA scroll state, footer scroll state.
