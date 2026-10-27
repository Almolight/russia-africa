# Handoff · Россия–Африка · интерактивная панель

**Дата:** 2026-10-28  
**Продукт:** hash-роутер панель (холст 1920×1080, на окне `zoom` целиком: Full HD ×1, 4K ×2): главная 54 страны → страна → тема. Live-блоки из `deck.json`. Направления — живой рендер брошюры (9 тем), кропы jpg только запасной путь. Языки RU / EN / FR.

---

## Запуск

Двойной клик из корня репозитория (как в `dashbords_2`): `install.bat` ставит Node ≥ 20, Chrome, зависимости и сборку; `start-kiosk.bat` поднимает `vite preview` на порту 5173 и открывает Chrome в киоске на этом ПК. Другой ПК: `start-kiosk-ip.bat 192.168.x.x` (IP запоминается). На сервере один раз от администратора: `scripts\windows\open-firewall.bat`. `start-dev.bat` — dev-сервер. Логика в `scripts/windows/`, батники только ASCII.

```bash
# кириллический path ломает Storybook — для SB только junction:
cd d:\Projects\russia-africa\block-library
npm run build          # киоск/preview читает dist
npm run preview -- --host 127.0.0.1 --port 5173
# или dev:
npm run dev -- --host 127.0.0.1 --port 5173
```

| URL | Что |
|-----|-----|
| http://127.0.0.1:5173/ | Панель (`PanelApp`) |
| http://127.0.0.1:5173/#/gallery | Галерея блоков (QA) |
| `#/c/{countryId}` | Страновой слайд |
| `#/c/{countryId}/t/{themeId}` | Тематический экран |

Junction: `d:\Projects\russia-africa` → тот же репо. **Storybook не использовать** как основной UI.

**Правило агентов:** `.cursor/rules/communication.mdc` — ответы на русском, строго по делу.

### Киоск-харднинг

| Слой | Где |
|------|-----|
| CSS | `block-library/src/kiosk/kiosk.css` — overflow/touch-action/user-select; media `pointer-events: none` + no-drag |
| JS | `block-library/src/kiosk/installKioskGuards.ts` — Ctrl+wheel/keys, pinch, multi-touch, contextmenu, dragstart (`passive: false`); вызов из `main.tsx` |
| Флаги | `scripts/windows/open-kiosk.ps1` — `--kiosk`, `--disable-pinch`, `--overscroll-history-navigation=0`, Translate/infobars. `--force-device-scale-factor=1` на обоих экранах |
| Кадр | `shellZoom.ts` — `zoom` на `.ra`: `min(окно / 1920, окно / 1080)`, на 1920×1080 и 3840×2160 ровно 1 и 2 |
| Opt-in | `.kiosk-scroll` / `.kiosk-keys` / `.kiosk-hit` — точечно, не на viewport |

Не возвращать `user-select: text` и `touch-action: pan/manipulation` на весь экран. Свой drag — pointer capture, не HTML5 DnD; на img `draggable={false}`.

---

## Источники (сверка)

| Файл / папка | Назначение |
|--------------|------------|
| `Готовы/Россия_Африка_карточки_19_стран_ПСР_рус.pptx` | Колода 19 RU. EN/FR 19 скрипты ждут в `Готовы`, файлов нет |
| `Готовы/Россия_Африка_карточки_35_стран_ПСР_{рус,англ,фран}_в3.pptx` | Колода 35, все три языка на месте |
| `Готовы/7_тем_брошюра_для_дашбордов_{en,fr}.pptx` | Старые растры тем (jpg-запасник). RU-файла 7 тем нет |
| QR `9_тем_брошюра_для_дашбордов_{рус,en,fr}.pptx` | Живые экраны направлений. В репо нет: пути в `extract_theme_scenes.py` (Downloads) |
| `Готовы/<страна>/` (подпапки) | Ранние выгрузки с картой (сейчас в deck карт нет) |
| `RussiaAfrica2026_touchpanel/` | Мокап UI (chrome, SEPY, темы-скрины) |
| `_deck_analysis/` | extract, apply RU/i18n, maps/PDF crops, BLOCKS.md |

Данные: `block-library/src/data/deck.json` — **54 страны**, у всех в каталоге `hasDeck: true`.  
Каталог: `src/panel/countryCatalog.ts`. На экране везде короткое имя (`catalogName`): главная, дропдаун, pill, чип темы, **заголовок слайда**, заглушка без deck, `document.title`. Официальное `ruFull/enFull/frFull` в каталоге есть, в UI не выводится. Имена пишет `_apply_country_names.py` (повторный прогон обновляет те же шесть полей). Короткие RU как на слайде PPT: Коморы, ДР Конго, Республика Конго, Сейшелы; полные остаются из списка Word. Порядок массива — список дашборда; на экране сортировка A–Z текущего языка (`catalogSorted`).  
`deck` `chrome.title` и `countryName()` в UI **не** используются.

**Пайплайн данных**

| Скрипт | Роль |
|--------|------|
| `extract_deck.py` | Разбор PPTX → блоки (match страны по title→id, не по порядку) |
| `apply_ru_decks.py` | RU 19+35 → `deck.json`, graft EN/FR если RU-текст не менялся |
| `apply_i18n_decks.py` | EN/FR 19+35 → overlay строк на текущий `deck.json` (геометрия/цифры RU) |
| `export_theme_lang_jpgs.py` | Старая брошюра 7 тем → jpg-запасник `public/theme/theme_{1–7}_{en,fr}.jpg`. Живые экраны этим не собираются |
| `extract_theme_scenes.py` | QR-брошюра 9 тем → `themeScenes.json` + `public/theme/live/<hash>`. Кадр (split, px, lw) читает из `themeLayouts.ts`; `gov` = кадр `urban`, `tech` = full 1920 |
| `_apply_country_names.py` | Короткие и полные имена → `countryCatalog.ts`. Повторный прогон обновляет шесть полей, короткие RU уже как на слайде |
| `apply_agro_xlsx.py` | FAO xlsx → ряды `agro` в `deck.json`. Ячейки в млн тонн; колонка «метрика» задаёт подпись. `тыс. тонн` → числа ×1000 и подпись тыс. тонн / thous. t / kt. Прогон 2026-10-27: 15 стран переведены в тыс. тонн, 30 «млн тонн» уже совпадали. Нет блока agro: angola, cabo-verde, comoros, gabon, liberia, rwanda, uganda. `#N/A`: eq-guinea, eritrea |
| `_apply_theme_crops.py` | Кропы под обрез EN/FR (`_theme_crop_fix.json`). В `THEME_LAYOUTS` не залито и для живых экранов не нужно |

Сопоставление стран — **по id/имени** (`country_meta_by_title` + aliases).  
`extract_deck.COUNTRIES` — неполный список; полные 54 — `CATALOG` в `_probe_titles.py` (apply_ru / apply_i18n подставляют его).  
Не править цифры «на глаз» против XML/PPTX без запроса.  
Повторный i18n: `python _deck_analysis/apply_i18n_decks.py` (сначала unwrap LString→RU, потом свежий overlay).

Extract легко теряет **боковые бенчмарки**, если шейп не в metrics-кластере или имя совпадает со значением страны:

| PPT-шейп | Куда в deck | UI |
|----------|-------------|-----|
| `el_losses_africa` (`16%` + «среднее по Африке…») | losses: `rank` + `note` (`split_el_africa`) | `EnergyBlock` metric--1 |
| второй `beds_per_10000` (обычно `12`) + ближайшая avg-подпись | beds: `benchmark` + `benchmarkLabel` (`attach_beds_africa`) | `HealthBlock` |

---

## Архитектура панели

```
App.tsx
 └─ PanelApp              hash → Home | Country + Dirs | Theme
     ├─ HomePage          сетка 54 страны (мокup)
     ├─ CountrySlide      ra-stage 1500×984; SEPY + lanes (dirs не внутри)
     ├─ DirsColumn        sibling 420px; синий фон не remount при смене страны
     └─ ThemePage         ThemeSlide из themeScenes (кропы jpg — запасной путь)
```

| Модуль | Путь |
|--------|------|
| Роутинг / футер / дропдаун / dirs enter-hold | `src/panel/PanelApp.tsx` |
| Страна + `DirsColumn` | `src/panel/CountrySlide.tsx` |
| Fit fixed-CSS блоков в ячейку | `src/panel/blockDesign.ts` + `--u` / `useBlockScale` |
| Оси Recharts | `src/blocks/shared/chartAxis.ts` (`axisLine` / `tickLine` / `plotFoot`) |
| Тема | `ThemePage.tsx` → `ThemeSlide.tsx` + `themeScenes.json` + `themeSlide.css`. Запас: `themeLayouts.ts` (`themeLayoutImg`) |
| Блоки | `src/panel/BlockView.tsx` + `localizeDeep` |
| Каталог 54 | `src/panel/countryCatalog.ts` (`catalogName` на экране; `catalogFullName` в данных, в UI не вызывается) |
| UI-строки | `src/panel/ui.ts` |
| Стили chrome | `src/panel/panel.css` |
| Колода | `src/data/deck.json` |
| Motion | `src/motion/` (`enabled.ts`, `timing.ts`, `TextSwap`, `useChartEnter`, `NumberPopIn`, `AxisTickPop`) |

`sceneFade.css` в репо есть, в `App.tsx` не импортируется. Home↔страна — смена экрана. Страна↔страна — dash-exit стадии + slide плиток dirs.

### Навигация

1. Главная → `#/c/{id}`.
2. Правый столбец «Направления» (`DirsColumn`, sibling слайда) → `#/c/{id}/t/{themeId}`.
3. Имена везде **короткие** (`catalogName`), в том числе заголовок слайда (uppercase 36px, `max-width: 1260px`), заглушка и `document.title`. `catalogFullName` на экран не идёт. Главная и дропдаун — A–Z языка, не порядок списка. На стадии `data-country={id}` (точечный CSS, сейчас Гана / food comment).
4. Футер страны/темы: Главная · pill страны (дропдаун всех 54) · RU/EN/FR · `logo_russia_africa_white.png`. Главная: тот же лого слева. Росконгресс на главной **скрыт** (файлы `public/brand/logo_roscongress_*` остаются; исходники комплекта — папка `Logo/`, в UI не подключены).
5. Idle: 120 с без касания на стране или теме, предупреждение 10 с, затем главная и язык RU. `IDLE_SECONDS = 120`, `WARN_SECONDS = 10`, `IDLE_ENABLED = true` в `PanelApp.tsx`.
6. Уход со страны: fade стадии (`MOTION_DASH_EXIT`) и slide-out плиток dirs, затем роут. Синий фон колонки остаётся; `is-hold` прячет только плитки между exit и enter.

Theme ids со сценой (9): `food` · `energy` · `logistics` · `finance` · `info` · `gov` · `urban` · `human` · `tech`.  
Кроп-layout в `THEME_LAYOUTS` есть у семи (без `gov` / `tech`) и используется, только если сцены нет.

---

## Страновые слайды

Одинаковый chrome: заголовок = `catalogName` (uppercase, не текст слайда PPT), **SEPY** `[128, 403, 677, 952]`, `.ra-sep` (ромбы, `z-index: 4`), `ra-dirs`. На корне стадии `data-country`.

Контент в **3 полосы (lanes)** между SEPY. Ряд **слева-сверху** (не центрировать). Сетка CSS **3 равные колонки** (`.ra-lane__row--grid`); `energy` / `tourism` (или `w ≥ 4.8″`) — `.ra-lane__cell--span2`, ровно две колонки вместе с промежутком, не ~1.5. Один блок `w ≥ 7.2″` (`digit` ~10″) — `.ra-lane__cell--span3` на всю строку. Ширины **не** из PPTX `b.w`. Буквы и `--u` — contain (`blockFit`); оболочка блока — **100% ячейки**, иначе карточка уже колонки.

`STRETCH_CHARTS` (`food` `water` `agro` `tourism` `food-alt` `agro-alt`) и **`digit`** — `fitH` = полная высота ячейки. Остальные считают `--u` от `boxH − LANE_PAD_Y`, но рамка всё равно на всю ячейку.

Отступы: сверху **12px**, снизу **6px** (`LANE_PAD_Y` / `LANE_PAD_BOTTOM`); по бокам **16px** (`LANE_PAD_X`, padding полосы). Между колонками **40px** (`CELL_GAP`) — как на слайде PPT, не 14. Ячейки по умолчанию `overflow: visible` (тики графиков). **Hidden** у `food-alt` / `agro-alt` / `rails-alt` / `water` / `ports` / `import` — иначе текст и график наезжают на SEPY. Ряд сетки: `grid-template-rows: minmax(0, 1fr)`.

**Сейчас в deck:** все 54 — full-grid (без блока `map`). Код map-layout в `CountrySlide` сохранён (карта слева + lanes справа), если карта снова появится в данных. Map-страницы — старые пропорциональные ширины, не 3-col.

Карточки направлений (`.ra-dir`) в тех же полосах SEPY (`.ra-dir-slot` по `BANDS`), **top-align** как блоки. Заголовок «Направления» — над первым сепом.

---

## Тематические экраны

Живой рендер брошюры. `ThemePage`: есть `THEME_SCENES[id]` → `ThemeSlide`, иначе кропы `THEME_LAYOUTS`, иначе fallback.

- Сцены: `themeScenes.json`, 9 тем. Узел: `bg` / `photo` / `line` / `rise`. Текст — параграфы и runs (кегль, цвет, bold/italic). Картинки — `public/theme/live/<hash>` с PPT-crop.
- Геометрия в дюймах. Кадр из split `THEME_LAYOUTS`: левая колонка height-fit, правая по `iwR`. `gov` сидит на кадре `urban`. `tech` — `mode: full`, баннер на 1920, без полосы-колонки.
- Язык: у узла свои `box` / `paras` / `src`. Смена языка — `RichSwap` внутри блока, блок не remount. Видимый заголовок — узел сцены; `h1.ra-sr` с `TextSwap` только для доступности.
- Кропы и `theme_*_{lang}.jpg` — запас, если сцены нет. `_theme_crop_fix.json` в раскладку не заливать.
- Пересбор сцен: `python _deck_analysis/extract_theme_scenes.py` (PPTX вне репо). Jpg-запасник: `python _deck_analysis/export_theme_lang_jpgs.py`.

---

## Fit / резкость

- Кадр `.ra` на всё окно — Chromium `zoom` (`shellZoom.ts`). На блок `transform: scale` / zoom не ставить: мылит ClearType.
- `blockFit` + CSS `calc(Npx * var(--u))` + `useBlockScale()` для Recharts. Оболочка в ячейке — `width/height: 100%`; `--u` не задаёт ширину карточки.
- `BLOCK_DESIGN` — родной холст 192 PPI. **tourism: 1260×350** (кегль/`--u`; серая KPI-панель **не** от этого холста — стык с 3-й колонкой сетки).
- `BOX_NATIVE` (scale 1, геометрия ячейки): `map`, `digit`, `treemap-cell`, `food-alt`, `ports-alt`, `top-com-alt`. `top-com-alt` есть и в `BLOCK_DESIGN`, но `BOX_NATIVE` побеждает.
- `BLOCK_DESIGN` у alt, которые **не** в `BOX_NATIVE`: `rails-alt` 576×354, `agro-alt` 606×350, `str-econ` 606×350, `islands` 602×345.
- **`digit`:** `blockFit` всегда считает `--u` от native `w×h×192` к ячейке (не только узкие `< 6″`). `DigitBlock` масштабирует left/top/font через `useBlockScale()`. Без этого холст ~1914×352 вылезает из полосы.
- Узкий `pop` — отдельная ветка в `blockFit`.
- Оси: `strokeWidth: 1` + `shapeRendering: crispEdges` (`chartAxis.ts` + CSS `.recharts-cartesian-axis-line`). Не 1.25 / 1.3. Подписи осей и категорий Y **чёрные** `#000` (`AXIS_TICK_FILL`, `tokens.css`). `makeAxisTickPop` отбрасывает Recharts `fill="#666"`. Не оставлять `#111` / `#666` на тиках.
- `plotFoot(u)` — **высота XAxis**, не дублировать в `margin.bottom` (иначе двойной зазор под осью).
- agro / food / water: нижние оси на одной линии; source `height: 26px * --u`. food `__chart-row` — `align-items: stretch`.

---

## Chrome / разделители

| Элемент | Как |
|---------|-----|
| SEPY / `.ra-sep` | `raLine` 0.7s, delay `40 + i*70` ms — **вместе** с rise блоков, не после |
| Полосы контента | `.ra-lanes` / `.ra-lane` / `.ra-lane__row--grid` / `.ra-lane__cell` / `--span2` / `--span3` |
| Направления | Фон `.ra-dirs` стабилен. Заголовок и `.ra-dirshard` не едут. Плитки: `is-enter` → `raSlideL` 0.75s, delay `180+k*90`; `is-dir-exit` → `raSlideLOut` 0.65s, delay `40+k*80`; `is-hold` прячет слоты |
| Декор футера | `img.ra-band` — **не** путать с `.ra-lane` |

`riseDoneMs` (`480 + riseMaxI * 70`, индекс блоков с 3) — часы графиков через `--block-rise-max-i`, не delay полосок.

---

## i18n

- Тексты в deck — `LString` `{ru, en?, fr?}` (`localize.ts`).
- Имена стран на экране — `catalogName`, не `LString` слайда и не `catalogFullName`.
- `localizeDeep` в `BlockView`; UI chrome — `UI[lang]` (`ui.ts`).
- Overlay EN/FR **не** трогает геометрию/`SKIP_KEYS` (x/y/w/h/цвета/числа).
- `formatSourceLine`: «Источник» / «Source» → множественное, если после двоеточия ≥2 организаций. Не трогает `et al.` и World Population Prospects. Вызов из `localizeDeep` (ключи `source*`), `BlockShell`, `EnergyBlock`.
- Пробел в подписи графика не схлопывать: `NumberPopIn` рисует пробел / nbsp / узкий пробел как `\u00a0` с классом `t-digit--space` (ширина 0.3em). Иначе `inline-block` по символам съедает пробел («1 000», «на 2024 г.»).
- Блоки матчятся по **type + порядок (y,x)**; digit `notes` — по координатам.
- Пустой EN/FR из extract не затирает непустой RU.
- Порты: шаблоны share/groups в `PortsBlock` по `lang` (не из deck).
- Смена языка **не** перезапускает rise / chart grow / digit pop-in.
- Text-swap — на подписях/легендах/UI; **не** на цифрах графиков и осях.
- `key` списков — по индексу/id, **не** по переведённому тексту (иначе remount убивает swap).

---

## Motion (`src/motion/`)

| Flag | Сейчас | Смысл |
|------|--------|--------|
| `MOTION_BLOCK_RISE` | `true` | Всплытие блоков (`translateY` + opacity) |
| `MOTION_DASH_EXIT` | `true` | Уход дашборда |
| `MOTION_TEXT_SWAP` | `true` | Смена языка (opacity + slide 4px, без blur) |
| `MOTION_CHARTS` | `true` | Рост баров / pie |
| `MOTION_CHART_NUMBERS` | `true` | Pop-in подписей после роста |
| `MOTION_NUMBER_POP` | `false` | KPI pop (выкл.) |

**TextSwap** (`TextSwap.tsx` + `text-swap.css`):  
exit ↑opacity → смена текста → enter-start ↓ → rest. **Без blur** (на киоске даёт mid-hitch).  
`--text-swap-dur: 150ms`, сдвиг 4px. CSS **обязан** иметь `transition` на `.t-text-swap`.  
Сетка главной: `key={lang}` — remount и новый A–Z, плитки заново `raUp`.

**Последовательность входа на страну**

1. Блоки **всплывают** (`--block-rise-dur: 480ms`, distance 28px, stagger 70ms, без `filter`). Индекс с 3.
2. SEPY — **параллельно** rise (`40 + i*70`), не после него.
3. Плитки dirs заезжают отдельно: `bumpDirsEnter` через 120ms после смены страны. Заголовок и shard стоят.
4. Графики **одним залпом**, ближе к концу rise всего слайда: `chartEnterOffsetMs` = `max(280, stageRiseDoneMs − 220)` + `CHART_AFTER_BLOCK_MS` (40). Не per-block `blockRiseOffsetMs`. До старта `seriesHide`: оси на месте, серии скрыты.
5. Рост ~**720ms** (`CHART_ANIM_MS` = `--chart-grow-dur`). CSS-бары дополнительно stagger `--chart-i * 70ms`.
6. Pop-in цифр на графике — на **82%** роста (`chartNumberOffsetMs`), не после полного хвоста. Тики осей: `food` и `water` — свои `makeFoodTick` / `makeWaterTick` (перенос по `\n`, пробелы через `NumberPopIn`). `agro` `pop` `gdp` — `AxisTickPop`, stagger 28ms, `ChartNumberSvg`.
7. `motionPlay → false` после `riseDoneMs + CHART_ANIM_MS + 660`.

**Смена страны / уход на главную**

- Стадия: fade + `translateY(12px)`, `--dash-exit-dur: 280ms`, без blur. После — `visibility: hidden`, чтобы слой не мигал перед unmount.
- Плитки dirs: `DIRS_EXIT_MS = 60 + 3*80 + 650`. Свап ждёт `max(dashExit, DIRS_EXIT) + 40`. Ранний `transitionend` стадии свап не запускает, пока dirs длиннее.
- `DirsColumn` вне `key` слайда. `is-hold` держится до кадра с `is-enter`.

**Один раз на вход**

- После entrance `motionPlay → false` (`SlideMotionContext`) — remount/обновления не крутят grow/pop.
- `NumberPopIn`: registry `__popPlayed` на `.ra-lanes`; смена `value` не в deps эффекта.
- `useChartEnter`: `startedRef` — повторный grow на том же входе не запускается. `skipGrowRef` не даёт снять классы роста, когда `play` гаснет.
- `PanelApp`: `playEntrance` пока `entranceDoneFor !== catalog.id`.

Ключевые файлы: `timing.ts`, `block-rise.css`, `chart-grow.css`, `dash-exit.css`, `text-swap.css`, `useChartEnter.ts`, `NumberPopIn.tsx`, `AxisTickPop.tsx`, `TextSwap.tsx`, `CountrySlide.tsx`, `PanelApp.tsx`.

---

## Блоки (заметки по вёрстке)

В `BlockView`:  
`food` `water` `agro` `energy` `pop` `edu` `health` `top-com` `roads` `rails` `ports` `tourism` `import` `investors` `gdp` `debt` `digit` `map` + `food-alt` `agro-alt` `rails-alt` `ports-alt` `top-com-alt` `str-econ` `islands` `treemap-cell`. В текущем `deck.json` типа `map` нет.

Типографика (192 dpi): секция **24px** · блок 16px · info/source 13px · Arial.

| Блок | Важно |
|------|--------|
| `tourism` | Span 2. Pie: `PieChart` `margin: 0`; total по центру дырки (`translate(-50%,-50%)`, CX/CY 150/140, OUTER 94). Проценты у кольца (`LABEL_GAP` 7, мелкие доли +5). Серая KPI: `left: calc(50% + 20px)` (`CELL_GAP/2`) = левый край 3-й колонки (как `water` ниже), `right:0` `bottom:0`. KPI — flex, не абсолют PPT. Не возвращать `left: 718px * --u` — дыра в сетке. 5 стран: comoros, mauritius, seychelles, ethiopia, cote-d-ivoire |
| `energy` | Span 2. Метрики — subgrid 4 колонки (подпись / значение / ранг / сноска), ряды одной высоты. Контент ряда по центру между пунктирами (`align-content: center`), числа с рангом на одной линии. Поля списка 32/18 от края серой плашки. Подпись с «, %…» режется на head + unit (`splitEnergyPct`): сначала flatten `\s+` → пробел, иначе голый `%` на новой строке не матчится. Head `nowrap`. «э/э» — `э/\u2060э`, не дробить. «Компании с перебоями в э/э,» одной строкой, `%` на следующей. Plot и ось `width: calc(100% - 22px * var(--u))`, иначе «100%» вылезает вправо. Сноска топлива из 4+ пунктов — пополам через `\n` (`wrapEnergyNote`), 11px, `pre-line`, max-width 160. Ранг `#9a4937`; сноска чёрная. Доля генерации: `showLabel` или ≥5%. Потери: `rank` = `16%` (не N/54), `note` = подпись Африки. Без `el_losses_africa` ряд потерь может отсутствовать |
| `agro` | LabelList `dataKey` сегмента, не stack total. Подпись сегмента масштабируется с `u` и прячется, если столбец уже или ниже `8*u` |
| `food` / `water` | Выравнивание comment/subtitle; water `--under-section` в ряду с food; totals **над** столбцами; min кегль подписей 13px. Тики X — свои (`makeFoodTick` / `makeWaterTick`), не общий `AxisTickPop`: `\n` = перенос, nbsp → пробел, `NumberPopIn` на строке. Food: `interval={0}`, без `CartesianGrid`. Water: ширина тика ≥128. Гана: `.ra-stage[data-country='ghana'] .food__comment` — 12px |
| `gdp` | Цвета линий заданы в `GdpBlock`, не из PPTX: `#C79A52` / `#1A6BB5` / `#111111` по индексу серии |
| `digit` | Span 3 (`w ≥ 7.2″`). `--u` от native дюймов × 192 к ячейке. Карта/title на одной левой оси. Серая KPI — flex 3 колонки (`.digit__panel--grid`), не абсолют PPT (иначе дыры после переносов). Легенда «столица»: красный кружок с чёрной обводкой (PPT ln). Словесные значения в колонке (`План/пилот` и т.п.) — тот же кегль, что у соседнего слова (`digitValueSizePt`, не PPT 7pt vs 9pt). Extract: `made_rec_paym` + `status_dpi`; **Нигер** `metrics_dpi` — сиблинг `digit`. 5 стран: rwanda, seychelles, angola, senegal, niger |
| `ports` | title из слайда; share/groups-шаблоны в компоненте по `lang`; кегль title 28 / body 18 (× `--u`). Ячейка `overflow: hidden` — текст не наезжает на SEPY (ЮАР) |
| `health` | 4–6 метрик. Вертикальный пунктир — `::after` серой плашки (`top 20 / bottom 48`), как у `edu`. Младенческая смертность и **число коек** — `benchmark` + `benchmarkLabel`, не `rank`. Койки: в PPT два `beds_per_10000` (страна слева, `12` справа) + TextBox «среднее по Африке / в 2021 г.». Подпись младенческой смертности в UI всегда две строки без скобок (`wrapInfantLabel`, RU/EN/FR) |
| `pop` | `segLabelPx` из deck задаёт `--pop-seg-fs` и снижает порог высоты сегмента до 8. Сейчас только Маврикий (`11`). Без поля — кегль `max(13px, 15px * --u)` |
| `edu` | Числа: колонки `72 / 50 / 1fr`. Бенчмарк — grid `76 + 1fr`, не flex, чтобы подпись не прыгала. Вертикальный пунктир — `::after` плашки (`top 20 / bottom 48`), как у `health` |
| `debt` | Узкий остаток колонки (`restW < MIN_REST_W`) режется по вертикали, не выносится подписью за карту. Процент в ячейке: ≥2%, либо ≥1% если колонка не узкая (`w < 0.14`) |
| `top-com` | Заголовок в слоте 42px × `--title-u`, как у соседей (не 20px). «Доля мировой добычи» (`info`) на `top: 42px`; «место» (`place`) `top: 4px`. График `top: 78` / dense `76`. Имена оси Y 18px. Полосы: обычные 74% (min 22px), dense 68% |
| `rails` | `statusTitle` — эвристики RU/EN/FR («статусу» / status / statut). Колонка `space-between`, источник внутри карточки, `overflow: hidden` — не садится на SEPY |
| `rails-alt` | Заголовок 24px, одна строка (`nowrap`). Серая плашка `#F2F2F2`. Две колонки — `pieces` role `col`, пункты по `\n`, маркеры ▪. Кегль колонок: `fitRailsFont` в ячейку, затем **×0.9** (`--rails-fs`; fallback CSS `11.7px * --u`). Пункты — предложения с точкой в конце (eq-guinea: дописаны RU/EN/FR в `body` и `pieces`). 4 страны: eq-guinea, guinea-bissau, libya, mali |
| `ports-alt` | `BOX_NATIVE`. Поток, не абсолют PPT: заголовок, подзаголовок, две колонки коридоров, иконка грузовика, комментарий (`pieces` role heading/title/caption/main/alt/comment). 2 страны: mali, uganda |
| `islands` | Только cabo-verde (`w` ~3.1″, одна колонка). `BLOCK_DESIGN` 602×345. Заголовок 24px, таблица остров / % населения, справа текст. Доли — строки, без TextSwap |
| `str-econ` | `BLOCK_DESIGN` 606×350. 3 страны: comoros, seychelles, somalia |
| `top-com-alt` | `BOX_NATIVE` (запись в `BLOCK_DESIGN` не используется). 3 страны: eswatini, south-sudan, chad |
| `food-alt` / `agro-alt` | Только eq-guinea. `food-alt` — `BOX_NATIVE` + stretch; `agro-alt` — `BLOCK_DESIGN` + stretch. `agro-alt` plot **78%** ширины ячейки (`AgroBlock.css`), не на всю колонку |
| `import` | График `flex: 1 1 0` (иначе высота ~58% и пустота снизу, Джибути). Ячейка `overflow: hidden` |

`food`: `sectionTitle` + `headline`.  
`water`: `headline` на линии food.headline.

---

## Сделано / открыто

### Сделано (к 2026-10-27)

- Мокап-shell → React-панель; сетка 54; темы/thumbs.
- **54 страны в `deck.json`**, catalog `hasDeck: true` (полная RU-колода 19+35).
- **EN/FR тексты на всех 54** из PPTX (`apply_i18n_decks.py`, match по id/title).
- **Экраны направлений — живой рендер** QR-брошюры 9 тем (`ThemeSlide` + `themeScenes.json` + `public/theme/live/`). `gov` на кадре `urban`, `tech` на всю ширину. Кропы `theme_*_{lang}.jpg` — запасной путь. `fracStyle` в `AltBlocks.tsx` удалён (больше не роняет `tsc`).
- SEPY + lanes; dirs в полосах SEPY.
- Fit через `--u` (без zoom); tourism 1260 + KPI в 3-ю колонку сетки; digit/energy/agro/food/water/ports правки.
- Motion: rise блоков; графики одним залпом ближе к концу rise всего слайда (`seriesHide` до старта); pop-in цифр на 82% роста и тики осей один раз; TextSwap и dash-exit **без blur**.
- Dirs: синяя колонка стабильна между странами; анимируются только плитки (enter / dir-exit / hold). SEPY вместе с rise (`40 + i*70`), не после `riseDoneMs`.
- Главная: логотип Росконгресса скрыт. Сетка и дропдаун — короткие имена, A–Z языка.
- Заголовок страны, заглушка и `document.title` — короткое имя каталога (`catalogName`). Четыре RU как на слайде и в `_apply_country_names.py`: Коморы, ДР Конго, Республика Конго, Сейшелы. `catalogFullName` в UI не вызывается.
- **islands** (cabo-verde), **ports-alt** (mali, uganda) — живые блоки, не заглушки.
- Agro сверен с xlsx «Сельское хозяйство» и с PPT. 30 стран — «млн тонн», числа как в ячейках. 15 стран с метрикой «тыс. тонн» — значения ×1000 и подпись тыс. тонн / thous. t / kt (как на слайде).
- Киоск: `--force-device-scale-factor=1` для резкости FHD.
- Оси графиков: единая толщина 1px + crispEdges (`chartAxis.ts`).
- GDP: контрастные линии (золото / синий / чёрный `#111111`), `deck.json` не трогать.
- Сетка слайда: 3 равные колонки, span 2 = ровно две, span 3 = вся строка (`digit`); карточка на всю ячейку (не letterbox). Зазор колонок **40px**, боковые поля **16px**. Оси ряда food/water/agro на одной линии.
- **tourism:** цифра donut в центре кольца; серая панель = 3-я колонка сетки (`50% + 20px`), на всю высоту ячейки (`STRETCH_CHARTS`).
- **digit:** вписывается в полосу (`--u` + span 3); не рисовать в абсолютных px 192 PPI без scale.
- Idle: тогда 60 с без касания; с 2026-10-28 — **120** с (см. ниже).
- LAN-dev: `npm run dev -- --host 0.0.0.0 --port 5173`.
- **rails-alt:** как PPT — плашка, две колонки с буллетами, заголовок 24px / текст 13px (`AltBlocks.tsx` + `AltBlocks.css`).
- **energy:** `16%` + «среднее по Африке в 2023 г.» на все 35 стран с рядом потерь (`el_losses_africa` → `rank`/`note`; extract: `split_el_africa`).
- **health / койки:** `12` + «среднее по Африке в 2021 г.» на все 28 стран с этим рядом (второй `beds_per_10000`; extract: `attach_beds_africa`). Подпись младенческой смертности — две строки.
- Подписи графиков держат пробел (`t-digit--space`). «Источник» → «Источники», если после двоеточия несколько организаций.
- Energy: метрики одним subgrid; food/water тики с переносом; Гана — сноска food 12px. Agro-подписи сегментов от `u`. Debt не выносит хвост за карту. Pop Маврикия — `segLabelPx: 11`. Флаги Сомали и Эфиопии заменены (`public/flags54`).

### Сделано (к 2026-10-28, визуальная вычитка)

- **Idle** 60→**120** с (`PanelApp.tsx`).
- Вылет на SEPY: ячейки `food-alt` / `agro-alt` / `rails-alt` / `water` / `ports` / `import` — `overflow: hidden`; ряд `minmax(0, 1fr)`.
- **rails:** `space-between`, источник в карточке.
- **energy:** `э/э` не рвётся; «Компании с перебоями в э/э,» одной строкой, `%` на второй; `splitEnergyPct` flatten; ось/plot поджаты справа (−22px × `--u`).
- **import:** график `flex: 1 1 0` (Джибути).
- **top-com:** слот заголовка 42px как у соседей; «доля мировой добычи» к «место»; график выше; имена Y 18px. Не поднимать кегль заголовка отдельно от слота.
- **digit:** словесные KPI в колонке одним кеглем (`digitValueSizePt`).
- **rails-alt:** после fit кегль **×0.9**. Eq-guinea: точки в конце пунктов (RU/EN/FR, `body` + `pieces`).
- **agro-alt** (eq-guinea): график 78% ширины ячейки.
- Подписи осей везде `#000` (тики + имена Y agro); `tokens.css` без привязки только к `.ra`.

### Открыто (по приоритету)

1. Вычитка визуала по странам (плотность при fit, edge-cases alt-блоков, длинные EN/FR строки). Заголовок — короткое имя, 36px, max-width 1260.
2. Пустые/кривые `comment` у food/water vs PPT, если всплывут.
3. `MOTION_NUMBER_POP` по запросу.
4. Map-layout — только если карты снова попадут в extract.
5. Senegal EN digit: у первой подписи легенды («Международные оптоволоконные кабели») нет `en` — localize падает на RU. Остальные подписи EN есть. У Анголы в той же строке британское *fibre*.
6. EN/FR колоды 19 и RU-файл 7 тем в `Готовы` отсутствуют; 9-темная брошюра лежит вне репо.

---

## Ограничения

- Storybook + кириллический path → junction `russia-africa`.
- Не менять цифры против PPTX/XML без запроса.
- После правок UI / `deck.json` — `npm run build` (киоск/`preview` отдают `dist`).
- Коммуникация: коротко, по делу, на русском.
