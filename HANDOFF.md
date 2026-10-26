# Handoff · Россия–Африка · интерактивная панель

**Дата:** 2026-10-26  
**Продукт:** hash-роутер панель (холст 1920×1080, на окне `zoom` целиком: Full HD ×1, 4K ×2): главная 54 страны → страна → тема. Live-блоки из `deck.json` + направления. Языки RU / EN / FR.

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
| `Готовы/Россия_Африка_карточки_19_стран_ПСР_{рус,англ,фран}.pptx` | Колода 19 |
| `Готовы/Россия_Африка_карточки_35_стран_ПСР_{рус,англ,фран}_в3.pptx` | Колода 35 |
| `Готовы/7_тем_брошюра_для_дашбордов_{рус,en,fr}.pptx` | Экраны направлений (растры) |
| `Готовы/<страна>/` (подпапки) | Ранние выгрузки с картой (сейчас в deck карт нет) |
| `RussiaAfrica2026_touchpanel/` | Мокап UI (chrome, SEPY, темы-скрины) |
| `_deck_analysis/` | extract, apply RU/i18n, maps/PDF crops, BLOCKS.md |

Данные: `block-library/src/data/deck.json` — **54 страны**, у всех в каталоге `hasDeck: true`.  
Каталог: `src/panel/countryCatalog.ts`. Короткое имя `ru/en/fr` и официальное `ruFull/enFull/frFull` (список Word, скрипт `_apply_country_names.py`). Порядок массива — список дашборда; на экране сортировка A–Z текущего языка (`catalogSorted`).  
`deck` `chrome.title` и `countryName()` в UI **не** используются.

**Пайплайн данных**

| Скрипт | Роль |
|--------|------|
| `extract_deck.py` | Разбор PPTX → блоки (match страны по title→id, не по порядку) |
| `apply_ru_decks.py` | RU 19+35 → `deck.json`, graft EN/FR если RU-текст не менялся |
| `apply_i18n_decks.py` | EN/FR 19+35 → overlay строк на текущий `deck.json` (геометрия/цифры RU) |
| `export_theme_lang_jpgs.py` | PPTX тем → `public/theme/theme_{1–7}_{en,fr}.jpg` (2200×1238) |
| `_apply_country_names.py` | Короткие и полные имена → `countryCatalog.ts` (опечатки Word поправлены в скрипте) |
| `apply_agro_xlsx.py` | FAO xlsx → ряды `agro` в `deck.json`. Прогон 2026-10-26: **0 правок** (уже совпадает). Нет блока agro: angola, cabo-verde, comoros, gabon, liberia, rwanda, uganda. `#N/A`: eq-guinea, eritrea |
| `_apply_theme_crops.py` | Расширение кропов тем под EN/FR (`_theme_crop_fix.json`). **В `themeLayouts.ts` не записано** — раскладка всё ещё исходный TL |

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
     └─ ThemePage         экраны направлений (кропы из theme_*_{lang}.jpg)
```

| Модуль | Путь |
|--------|------|
| Роутинг / футер / дропдаун / dirs enter-hold | `src/panel/PanelApp.tsx` |
| Страна + `DirsColumn` | `src/panel/CountrySlide.tsx` |
| Fit fixed-CSS блоков в ячейку | `src/panel/blockDesign.ts` + `--u` / `useBlockScale` |
| Оси Recharts | `src/blocks/shared/chartAxis.ts` (`axisLine` / `tickLine` / `plotFoot`) |
| Тема | `src/panel/ThemePage.tsx` + `themeLayouts.ts` (`themeLayoutImg`) |
| Блоки | `src/panel/BlockView.tsx` + `localizeDeep` |
| Каталог 54 | `src/panel/countryCatalog.ts` (`catalogName` короткое, `catalogFullName` официальное) |
| UI-строки | `src/panel/ui.ts` |
| Стили chrome | `src/panel/panel.css` |
| Колода | `src/data/deck.json` |
| Motion | `src/motion/` (`enabled.ts`, `timing.ts`, `TextSwap`, `useChartEnter`, `NumberPopIn`, `AxisTickPop`) |

`sceneFade.css` в репо есть, в `App.tsx` не импортируется. Home↔страна — смена экрана. Страна↔страна — dash-exit стадии + slide плиток dirs.

### Навигация

1. Главная → `#/c/{id}`.
2. Правый столбец «Направления» (`DirsColumn`, sibling слайда) → `#/c/{id}/t/{themeId}`.
3. Имена: главная, дропдаун, pill футера и чип «назад» на теме — **короткие** (`catalogName`). Заголовок странового слайда, заглушка без deck и `document.title` — **официальные** (`catalogFullName`), uppercase 36px, `max-width: 1260px`. Главная и дропдаун — A–Z языка, не порядок списка.
4. Футер страны/темы: Главная · pill страны (дропдаун всех 54) · RU/EN/FR · `logo_russia_africa_white.png`. Главная: тот же лого слева. Росконгресс на главной **скрыт** (файлы `public/brand/logo_roscongress_*` остаются; исходники комплекта — папка `Logo/`, в UI не подключены).
5. Idle-warn ~60с / 10с предупреждение, затем главная и язык RU. `IDLE_ENABLED = true` в `PanelApp.tsx`.
6. Уход со страны: fade стадии (`MOTION_DASH_EXIT`) и slide-out плиток dirs, затем роут. Синий фон колонки остаётся; `is-hold` прячет только плитки между exit и enter.

Theme ids с layout (7 брошюра): `food` · `energy` · `logistics` · `finance` · `info` · `urban` · `human`.  
В каталоге ещё бывают `gov` · `tech` — без TL-layout → fallback.

---

## Страновые слайды

Одинаковый chrome: заголовок = `catalogFullName` (не текст слайда PPT), **SEPY** `[128, 403, 677, 952]`, `.ra-sep` (ромбы, `z-index: 4`), `ra-dirs`.

Контент в **3 полосы (lanes)** между SEPY. Ряд **слева-сверху** (не центрировать). Сетка CSS **3 равные колонки** (`.ra-lane__row--grid`); `energy` / `tourism` (или `w ≥ 4.8″`) — `.ra-lane__cell--span2`, ровно две колонки вместе с промежутком, не ~1.5. Один блок `w ≥ 7.2″` (`digit` ~10″) — `.ra-lane__cell--span3` на всю строку. Ширины **не** из PPTX `b.w`. Буквы и `--u` — contain (`blockFit`); оболочка блока — **100% ячейки**, иначе карточка уже колонки.

`STRETCH_CHARTS` (`food` `water` `agro` `tourism` `food-alt` `agro-alt`) и **`digit`** — `fitH` = полная высота ячейки. Остальные считают `--u` от `boxH − LANE_PAD_Y`, но рамка всё равно на всю ячейку.

Отступы: сверху **12px**, снизу **6px** (`LANE_PAD_Y` / `LANE_PAD_BOTTOM`); по бокам **16px** (`LANE_PAD_X`, padding полосы). Между колонками **40px** (`CELL_GAP`) — как на слайде PPT, не 14. Ячейки `overflow: visible` (подписи столбцов).

**Сейчас в deck:** все 54 — full-grid (без блока `map`). Код map-layout в `CountrySlide` сохранён (карта слева + lanes справа), если карта снова появится в данных. Map-страницы — старые пропорциональные ширины, не 3-col.

Карточки направлений (`.ra-dir`) в тех же полосах SEPY (`.ra-dir-slot` по `BANDS`), **top-align** как блоки. Заголовок «Направления» — над первым сепом.

---

## Тематические экраны

- Кропы из растра: `THEME_LAYOUTS` в `themeLayouts.ts` — **одна** раскладка на все языки, координаты исходного touchpanel TL. Расширение под обрез EN/FR посчитано (`_theme_crop_fix.json`), в файл **не** применено.
- Картинка по языку: `themeLayoutImg(layout, lang)` → `/theme/theme_N_{ru|en|fr}.jpg`.
- Ассеты: `public/theme/theme_{1–7}_{ru,en,fr}.jpg` (все 2200×1238).
- Переэкспорт EN/FR: `python _deck_analysis/export_theme_lang_jpgs.py`.
- Смена языка на теме меняет `src` кропов; title — через `TextSwap`.

---

## Fit / резкость

- Кадр `.ra` на всё окно — Chromium `zoom` (`shellZoom.ts`). На блок `transform: scale` / zoom не ставить: мылит ClearType.
- `blockFit` + CSS `calc(Npx * var(--u))` + `useBlockScale()` для Recharts. Оболочка в ячейке — `width/height: 100%`; `--u` не задаёт ширину карточки.
- `BLOCK_DESIGN` — родной холст 192 PPI. **tourism: 1260×350** (кегль/`--u`; серая KPI-панель **не** от этого холста — стык с 3-й колонкой сетки).
- `BOX_NATIVE` (scale 1, геометрия ячейки): `map`, `digit`, `treemap-cell`, `food-alt`, `ports-alt`, `top-com-alt`. `top-com-alt` есть и в `BLOCK_DESIGN`, но `BOX_NATIVE` побеждает.
- `BLOCK_DESIGN` у alt, которые **не** в `BOX_NATIVE`: `rails-alt` 576×354, `agro-alt` 606×350, `str-econ` 606×350, `islands` 602×345.
- **`digit`:** `blockFit` всегда считает `--u` от native `w×h×192` к ячейке (не только узкие `< 6″`). `DigitBlock` масштабирует left/top/font через `useBlockScale()`. Без этого холст ~1914×352 вылезает из полосы.
- Узкий `pop` — отдельная ветка в `blockFit`.
- Оси: `strokeWidth: 1` + `shapeRendering: crispEdges` (`chartAxis.ts` + CSS `.recharts-cartesian-axis-line`). Не 1.25 / 1.3.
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
- Имена стран на экране — каталог, не `LString` слайда. `catalogName` / `catalogFullName`.
- `localizeDeep` в `BlockView`; UI chrome — `UI[lang]` (`ui.ts`).
- Overlay EN/FR **не** трогает геометрию/`SKIP_KEYS` (x/y/w/h/цвета/числа).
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
6. Pop-in цифр на графике — на **82%** роста (`chartNumberOffsetMs`), не после полного хвоста. Тики осей — `AxisTickPop` (`food` `water` `agro` `pop` `gdp`), stagger 28ms, тот же `ChartNumberSvg`.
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
| `tourism` | Span 2. Pie: `PieChart` `margin: 0`; total по центру дырки (`translate(-50%,-50%)`, CX/CY 148/132). Серая KPI: `left: calc(50% + 20px)` (`CELL_GAP/2`) = левый край 3-й колонки (как `water` ниже), `right:0` `bottom:0`. KPI — flex, не абсолют PPT. Не возвращать `left: 718px * --u` — дыра в сетке. 5 стран: comoros, mauritius, seychelles, ethiopia, cote-d-ivoire |
| `energy` | Span 2. График справа: `left` по холсту, `right: 0`, тянется до края ячейки. Потери: `rank` = `16%` (не N/54), `note` = подпись Африки. Без `el_losses_africa` в PPT ряд потерь может отсутствовать (Бурунди, Коморы…) |
| `agro` | LabelList `dataKey` сегмента, не stack total |
| `food` / `water` | Выравнивание comment/subtitle; water `--under-section` в ряду с food; totals **над** столбцами; min кегль подписей 13px |
| `gdp` | Цвета линий **не из PPTX** (три синих плохо читаются): `#C79A52` / `#1A6BB5` / `#2D7A4F` по индексу серии в `GdpBlock` |
| `digit` | Span 3 (`w ≥ 7.2″`). `--u` от native дюймов × 192 к ячейке. Карта/title на одной левой оси. Серая KPI — flex 3 колонки (`.digit__panel--grid`), не абсолют PPT (иначе дыры после переносов). Extract: `made_rec_paym` + `status_dpi`; **Нигер** `metrics_dpi` — сиблинг `digit`. 5 стран: rwanda, seychelles, angola, senegal, niger |
| `ports` | title из слайда; share/groups-шаблоны в компоненте по `lang`; кегль title 28 / body 18 (× `--u`) |
| `health` | 4–6 метрик. Младенческая смертность и **число коек** — `benchmark` + `benchmarkLabel`, не `rank`. Койки: в PPT два `beds_per_10000` (страна слева, `12` справа) + TextBox «среднее по Африке / в 2021 г.» |
| `rails` | `statusTitle` — эвристики RU/EN/FR («статусу» / status / statut) |
| `rails-alt` | Заголовок 24px, одна строка (`nowrap`). Серая плашка `#F2F2F2` (PPT bg1 lumMod 95%). Две колонки — `pieces` role `col`, пункты по `\n`, маркеры ▪, кегль колонок **13px**. Не `fracStyle` (функция в `AltBlocks.tsx` мёртвая и роняет `tsc`). 4 страны: eq-guinea, guinea-bissau, libya, mali |
| `ports-alt` | `BOX_NATIVE`. Поток, не абсолют PPT: заголовок, подзаголовок, две колонки коридоров, иконка грузовика, комментарий (`pieces` role heading/title/caption/main/alt/comment). 2 страны: mali, uganda |
| `islands` | Только cabo-verde (`w` ~3.1″, одна колонка). `BLOCK_DESIGN` 602×345. Заголовок 24px, таблица остров / % населения, справа текст. Доли — строки, без TextSwap |
| `str-econ` | `BLOCK_DESIGN` 606×350. 3 страны: comoros, seychelles, somalia |
| `top-com-alt` | `BOX_NATIVE` (запись в `BLOCK_DESIGN` не используется). 3 страны: eswatini, south-sudan, chad |
| `food-alt` / `agro-alt` | Только eq-guinea. `food-alt` — `BOX_NATIVE` + stretch; `agro-alt` — `BLOCK_DESIGN` + stretch |

`food`: `sectionTitle` + `headline`.  
`water`: `headline` на линии food.headline.

---

## Сделано / открыто

### Сделано (к 2026-10-26)

- Мокап-shell → React-панель; сетка 54; темы/thumbs.
- **54 страны в `deck.json`**, catalog `hasDeck: true` (полная RU-колода 19+35).
- **EN/FR тексты на всех 54** из PPTX (`apply_i18n_decks.py`, match по id/title).
- **EN/FR экраны направлений**: `theme_*_{en,fr}.jpg` + `themeLayoutImg`.
- SEPY + lanes; dirs в полосах SEPY.
- Fit через `--u` (без zoom); tourism 1260 + KPI в 3-ю колонку сетки; digit/energy/agro/food/water/ports правки.
- Motion: rise блоков; графики одним залпом ближе к концу rise всего слайда (`seriesHide` до старта); pop-in цифр на 82% роста и тики осей (`AxisTickPop`) один раз; TextSwap и dash-exit **без blur**.
- Dirs: синяя колонка стабильна между странами; анимируются только плитки (enter / dir-exit / hold). SEPY вместе с rise (`40 + i*70`), не после `riseDoneMs`.
- Главная: логотип Росконгресса скрыт. Сетка и дропдаун — короткие имена, A–Z языка.
- Заголовок страны и `document.title` — официальное имя из каталога (`ruFull` / `enFull` / `frFull`), не заголовок слайда PPT.
- **islands** (cabo-verde), **ports-alt** (mali, uganda) — живые блоки, не заглушки.
- Agro сверен с FAO xlsx (`apply_agro_xlsx.py`): расхождений нет.
- Киоск: `--force-device-scale-factor=1` для резкости FHD.
- Оси графиков: единая толщина 1px + crispEdges (`chartAxis.ts`).
- GDP: контрастные линии (золото / синий / зелёный), `deck.json` не трогать.
- Сетка слайда: 3 равные колонки, span 2 = ровно две, span 3 = вся строка (`digit`); карточка на всю ячейку (не letterbox). Зазор колонок **40px**, боковые поля **16px**. Оси ряда food/water/agro на одной линии.
- **tourism:** цифра donut в центре кольца; серая панель = 3-я колонка сетки (`50% + 20px`), на всю высоту ячейки (`STRETCH_CHARTS`).
- **digit:** вписывается в полосу (`--u` + span 3); не рисовать в абсолютных px 192 PPI без scale.
- Idle: 60 с без касания на стране или теме — предупреждение 10 с, затем главная и RU.
- LAN-dev: `npm run dev -- --host 0.0.0.0 --port 5173`.
- **rails-alt:** как PPT — плашка, две колонки с буллетами, заголовок 24px / текст 13px (`AltBlocks.tsx` + `AltBlocks.css`).
- **energy:** `16%` + «среднее по Африке в 2023 г.» на все 35 стран с рядом потерь (`el_losses_africa` → `rank`/`note`; extract: `split_el_africa`).
- **health / койки:** `12` + «среднее по Африке в 2021 г.» на все 28 стран с этим рядом (второй `beds_per_10000`; extract: `attach_beds_africa`).

### Открыто (по приоритету)

1. Вычитка визуала по странам (плотность при fit, edge-cases alt-блоков, длинные EN/FR строки). Длинные официальные названия в заголовке (uppercase 36px, max-width 1260) — не заходить на первую полосу SEPY.
2. Пустые/кривые `comment` у food/water vs PPT, если всплывут.
3. `MOTION_NUMBER_POP` по запросу.
4. Map-layout — только если карты снова попадут в extract.
5. Senegal EN digit: у первой подписи легенды («Международные оптоволоконные кабели») нет `en` — localize падает на RU. Остальные подписи EN есть. У Анголы в той же строке британское *fibre*.
6. Кропы тем под обрез EN/FR посчитаны (`_theme_crop_fix.json`), в `THEME_LAYOUTS` не залиты. Сейчас одна раскладка TL на все языки.
7. `npm run build` падает на `TS6133`: неиспользуемый `fracStyle` в `AltBlocks.tsx` (~909). К визуалу не относится (`rails-alt` его не вызывает). Ось GDP (`GdpYearTick`, `x: string | number`) уже собирается. Киоск — от уже собранного `dist` или `vite` dev.

---

## Ограничения

- Storybook + кириллический path → junction `russia-africa`.
- Не менять цифры против PPTX/XML без запроса.
- После правок UI / `deck.json` — `npm run build` (киоск/`preview` отдают `dist`).
- Коммуникация: коротко, по делу, на русском.
