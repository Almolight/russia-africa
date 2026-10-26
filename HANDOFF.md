# Handoff · Россия–Африка · интерактивная панель

**Дата:** 2026-10-26  
**Продукт:** hash-роутер панель (мокup chrome 1920×1080): главная 54 страны → страна → тема. Live-блоки из `deck.json` + направления. Языки RU / EN / FR.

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
| Флаги | `scripts/windows/open-kiosk.ps1` — `--kiosk`, `--disable-pinch`, `--overscroll-history-navigation=0`, Translate/infobars |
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
Каталог: `src/panel/countryCatalog.ts`.

**Пайплайн данных**

| Скрипт | Роль |
|--------|------|
| `extract_deck.py` | Разбор PPTX → блоки (match страны по title→id, не по порядку) |
| `apply_ru_decks.py` | RU 19+35 → `deck.json`, graft EN/FR если RU-текст не менялся |
| `apply_i18n_decks.py` | EN/FR 19+35 → overlay строк на текущий `deck.json` (геометрия/цифры RU) |
| `export_theme_lang_jpgs.py` | PPTX тем → `public/theme/theme_{1–7}_{en,fr}.jpg` (2200×1238) |

Сопоставление стран — **по id/имени** (`country_meta_by_title` + aliases).  
Не править цифры «на глаз» против XML/PPTX без запроса.  
Повторный i18n: `python _deck_analysis/apply_i18n_decks.py` (сначала unwrap LString→RU, потом свежий overlay).

---

## Архитектура панели

```
App.tsx
 └─ PanelApp              hash → Home | CountrySlide | ThemePage
     ├─ HomePage          сетка 54 страны (мокup)
     ├─ CountrySlide      ra-stage 1500×984 + ra-dirs 420px; SEPY + lanes
     └─ ThemePage         экраны направлений (кропы из theme_*_{lang}.jpg)
```

| Модуль | Путь |
|--------|------|
| Роутинг / футер / дропдаун стран | `src/panel/PanelApp.tsx` |
| Страна | `src/panel/CountrySlide.tsx` |
| Fit fixed-CSS блоков в ячейку | `src/panel/blockDesign.ts` + `--u` / `useBlockScale` |
| Тема | `src/panel/ThemePage.tsx` + `themeLayouts.ts` (`themeLayoutImg`) |
| Блоки | `src/panel/BlockView.tsx` + `localizeDeep` |
| Каталог 54 | `src/panel/countryCatalog.ts` |
| UI-строки | `src/panel/ui.ts` |
| Стили chrome | `src/panel/panel.css` |
| Колода | `src/data/deck.json` |
| Motion | `src/motion/` (`enabled.ts`, `TextSwap`, `useChartEnter`, `NumberPopIn`, `*-rise/grow/swap.css`) |

### Навигация

1. Главная → `#/c/{id}`.
2. Правый столбец «Направления» → `#/c/{id}/t/{themeId}`.
3. Футер: Главная · pill страны (дропдаун всех 54) · RU/EN/FR · лого.
4. Idle-warn ~60с / 10с предупреждение.
5. Уход с дашборда: `MOTION_DASH_EXIT`, затем роут.

Theme ids с layout (7 брошюра): `food` · `energy` · `logistics` · `finance` · `info` · `urban` · `human`.  
В каталоге ещё бывают `gov` · `tech` — без TL-layout → fallback.

---

## Страновые слайды

Одинаковый chrome: заголовок, **SEPY** `[128, 403, 677, 952]`, `.ra-sep` (ромбы), `ra-dirs`.

Контент в **3 полосы (lanes)** между SEPY; ряд **вертикально центрируется** в полосе, внутри ряда — **top-align**.

**Сейчас в deck:** все 54 — full-grid (без блока `map`). Код map-layout в `CountrySlide` сохранён (карта слева + lanes справа), если карта снова появится в данных.

Карточки направлений (`.ra-dir`) стоят в тех же полосах SEPY, что и инфо-блоки (`.ra-dir-slot` по `BANDS`), заголовок «Направления» — в зоне над первым сепом.

---

## Тематические экраны

- Кропы из растра: `THEME_LAYOUTS` в `themeLayouts.ts` (координаты из touchpanel TL).
- Картинка по языку: `themeLayoutImg(layout, lang)` → `/theme/theme_N_{ru|en|fr}.jpg`.
- Ассеты: `public/theme/theme_{1–7}_{ru,en,fr}.jpg` (все 2200×1238).
- Переэкспорт EN/FR: `python _deck_analysis/export_theme_lang_jpgs.py`.
- Смена языка на теме меняет `src` кропов; title — через `TextSwap`.

---

## Fit / резкость

- **Не** `transform: scale` / zoom на блок — мылит ClearType.
- `blockFit` + CSS `calc(Npx * var(--u))` + `useBlockScale()` для Recharts.
- `BLOCK_DESIGN` — родной холст 192 PPI. **tourism: 1260×350** (было 770 → `--u>1`, серая панель налезала на pie).
- `BOX_NATIVE`: `map`, `digit`, `treemap-cell`, `*-alt`, `str-econ` — scale 1, геометрия от ячейки.
- Узкий `digit` / `pop` — отдельные ветки в `blockFit`.

---

## Chrome / разделители

| Элемент | Как |
|---------|-----|
| SEPY / `.ra-sep` | `raLine`, delay `120 + i*380` ms (по очереди) |
| Полосы контента | `.ra-lanes` / `.ra-lane` / `.ra-lane__row` / `.ra-lane__cell` |
| Направления | `.ra-dirs` / `.ra-dirhead` / `.ra-dir-slot` / `.ra-dir` |
| Декор футера | `img.ra-band` — **не** путать с `.ra-lane` |

Старт выезда полосок — после всплытия блоков (`riseDoneMs + i*380`).

---

## i18n

- Тексты в deck — `LString` `{ru, en?, fr?}` (`localize.ts`).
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
| `MOTION_TEXT_SWAP` | `true` | Смена языка (blur + slide) |
| `MOTION_CHARTS` | `true` | Рост баров / pie |
| `MOTION_CHART_NUMBERS` | `true` | Pop-in подписей после роста |
| `MOTION_NUMBER_POP` | `false` | KPI pop (выкл.) |

**TextSwap** (`TextSwap.tsx` + `text-swap.css`, transitions.dev):  
exit ↑blur → смена текста → enter-start ↓ → animate to rest.  
`--text-swap-dur: 150ms`. CSS **обязан** иметь `transition` на `.t-text-swap`.

**Последовательность входа на страну**

1. Блоки **всплывают** (`--block-rise-dur: 480ms`, distance 28px, stagger 70ms).
2. График каждого блока стартует **после своего** rise (`blockRiseOffsetMs + CHART_AFTER_BLOCK_MS`), не все разом.
3. Рост графика ~**720ms**, мягкий ease; CSS `--chart-grow-dur` совпадает с `CHART_ANIM_MS`.
4. Pop-in цифр на графике — в хвосте роста **своего** блока.
5. Полоски SEPY — после общего rise, со своим stagger.

**Один раз на вход**

- После entrance `motionPlay → false` (`SlideMotionContext`) — remount/обновления не крутят grow/pop.
- `NumberPopIn`: registry `__popPlayed` на `.ra-lanes`; смена `value` не в deps эффекта.
- `useChartEnter`: `startedRef` — повторный grow на том же входе не запускается.
- `PanelApp`: `playEntrance` пока `entranceDoneFor !== catalog.id`.

Ключевые файлы: `block-rise.css`, `chart-grow.css`, `text-swap.css`, `useChartEnter.ts`, `NumberPopIn.tsx`, `TextSwap.tsx`, `CountrySlide.tsx`.

---

## Блоки (заметки по вёрстке)

В `BlockView`:  
`food` `water` `agro` `energy` `pop` `edu` `health` `top-com` `roads` `rails` `ports` `tourism` `import` `investors` `gdp` `debt` `digit` `map` + alt / `str-econ`.

Типографика (192 dpi): секция **24px** · блок 16px · info/source 13px · Arial.

| Блок | Важно |
|------|--------|
| `tourism` | Design **1260**; panel `right:0`; 5 стран: comoros, mauritius, seychelles, ethiopia, cote-d-ivoire |
| `energy` | Правая колонка flex (не absolute); africa-note с `el_losses_africa` |
| `agro` | LabelList `dataKey` сегмента, не stack total |
| `food` / `water` | Выравнивание comment/subtitle; water `--under-section` в ряду с food |
| `digit` | BOX_NATIVE; notes match по x/y при i18n; legend не наезжает на карту |
| `ports` | title из слайда; share/groups-шаблоны в компоненте по `lang` |
| `rails` | `statusTitle` — эвристики RU/EN/FR («статусу» / status / statut) |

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
- Fit через `--u` (без zoom); tourism 1260; digit/energy/agro/food/water/ports правки.
- Motion: rise → charts по блоку; pop-in цифр один раз; **TextSwap** при смене языка.
- Киоск: `--force-device-scale-factor=1` для резкости FHD.

### Открыто (по приоритету)

1. Вычитка визуала по странам (плотность при fit, edge-cases alt-блоков, длинные EN/FR строки).
2. Пустые/кривые `comment` у food/water vs PPT, если всплывут.
3. `MOTION_NUMBER_POP` по запросу.
4. Map-layout — только если карты снова попадут в extract.
5. Senegal EN digit: на слайде нет «International fiber…» — EN падает на RU через localize fallback.

---

## Ограничения

- Storybook + кириллический path → junction `russia-africa`.
- Не менять цифры против PPTX/XML без запроса.
- После правок UI / `deck.json` — `npm run build` (киоск/`preview` отдают `dist`).
- Коммуникация: коротко, по делу, на русском.
