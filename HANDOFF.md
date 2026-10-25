# Handoff · Россия–Африка · интерактивная панель

**Дата:** 2026-10-25  
**Продукт:** hash-роутер панель (мокup chrome 1920×1080): главная 54 страны → страна → тема. Live-блоки из `deck.json` + направления. Языки RU / EN / FR.

---

## Запуск

Двойной клик из корня репозитория (как в `dashbords_2`): `install.bat` ставит Node ≥ 20, Chrome, зависимости и сборку; `start-kiosk.bat` поднимает `vite preview` на порту 5173 и открывает Chrome в киоске на этом ПК. Другой ПК: `start-kiosk-ip.bat 192.168.x.x` (IP запоминается). На сервере один раз от администратора: `scripts\windows\open-firewall.bat`. `start-dev.bat` — dev-сервер. Логика в `scripts/windows/`, батники только ASCII.

```bash
# кириллический path ломает Storybook — для SB только junction:
cd d:\Projects\russia-africa\block-library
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

---

## Источники (сверка)

| Файл / папка | Назначение |
|--------------|------------|
| `Готовы/Россия_Африка_карточки_19_стран_ПСР_{рус,англ,фран}.pptx` | Базовая колода → `deck.json` |
| `Готовы/<страна>/` (подпапки, не корень) | Новые страны с картой: PPTX → extract |
| `RussiaAfrica2026_touchpanel/` | Мокап UI (chrome, SEPY, темы-скрины) |
| `_deck_analysis/` | extract, merge i18n, maps/PDF crops, BLOCKS.md |
| `_deck_analysis/extract_folder_countries.py` | Выгрузка стран из папок `Готовы` |
| `_deck_analysis/crop_maps_from_pdf.py` / `extract_maps.py` | Карты стран |

Данные: `block-library/src/data/deck.json`.  
Каталог 54 стран: `src/panel/countryCatalog.ts` (`hasDeck`, `themes`, флаги).  
Пайплайн: `extract_deck.py` / `extract_folder_countries.py` → merge → `deck.json`.  
Сопоставление стран — **по id/имени**, не по порядку слайдов.  
Не править цифры «на глаз» против XML/PPTX без запроса.

---

## Архитектура панели

```
App.tsx
 └─ PanelApp              hash → Home | CountrySlide | ThemePage
     ├─ HomePage          сетка 54 страны (мокup)
     ├─ CountrySlide      ra-stage 1500×984 + ra-dirs 420px; SEPY + lanes
     └─ ThemePage         экраны направлений (мокup layouts / thumbs)
```

| Модуль | Путь |
|--------|------|
| Роутинг / футер / дропдаун стран | `src/panel/PanelApp.tsx` |
| Страна (2 типа вёрстки) | `src/panel/CountrySlide.tsx` |
| Fit fixed-CSS блоков в ячейку | `src/panel/blockDesign.ts` |
| Тема | `src/panel/ThemePage.tsx` + `themeLayouts.ts` |
| Блоки | `src/panel/BlockView.tsx` |
| Каталог 54 | `src/panel/countryCatalog.ts` |
| Стили chrome | `src/panel/panel.css` |
| Колода | `src/data/deck.json` |
| Motion | `src/motion/enabled.ts` |

### Навигация

1. Главная → `#/c/{id}`.
2. Правый столбец «Направления» → `#/c/{id}/t/{themeId}`.
3. Футер: Главная · pill страны (дропдаун всех 54) · RU/EN/FR · лого.
4. Idle-warn ~60с / 10с предупреждение.
5. Уход с дашборда: `MOTION_DASH_EXIT`, затем роут.

Theme ids: `food` · `energy` · `logistics` · `finance` · `info` · `gov` · `urban` · `human` · `tech`

---

## Два типа страновых слайдов

Одинаковый chrome: заголовок, **SEPY** `[128, 403, 677, 952]`, `.ra-sep` (ромбы с двух сторон), `ra-dirs`.

Контент раскладывается в **3 полосы (lanes)** между SEPY; ряд блоков **вертикально центрируется** в полосе, внутри ряда — **top-align** (общие baseline заголовков).

### 1. Без карты (full grid) — 17 в deck

Примеры: `burundi`, `egypt`, `rwanda`, …  
Ряды из всех блоков (cluster по Y). Ширина полосы = `SEP_WIDTH` (1410px).

### 2. С картой — 15 в deck

`algeria`, `angola`, `cote-d-ivoire`, `eswatini`, `ghana`, `guinea-bissau`, `lesotho`, `liberia`, `mali`, `mauritania`, `senegal`, `tanzania`, `the-gambia`, `togo`, `tunisia`

- Карта слева: scale в `MAX_MAP_FRAC` ширины, **по центру** высоты контента SEPY; `z-index` выше сепов (линия не режет карту).
- Графики справа в тех же 3 lanes (`clusterRows` без `map`).
- Узкие PPT-ячейки → `blockFit()` из `blockDesign.ts` (design size Бурунди → `transform: scale`).

`deck.json` сейчас **32** страны с блоками; остальные в каталоге `hasDeck: false` → «скоро».

---

## Chrome / разделители

| Элемент | Как |
|---------|-----|
| SEPY / `.ra-sep` | Мокап: линия `#173A56`, ромбы слева и справа, анимация `raLine` |
| Полосы контента | `.ra-lanes` / `.ra-lane` / `.ra-lane__row` / `.ra-lane__cell` |
| Декор футера | `img.ra-band` (brand strip) — **не** путать с `.ra-lane` |
| Старый PPT chrome | `chrome.rules` в deck ещё есть у full-grid; **рендер lanes/SEPY**, не `.stage-rule` |

---

## i18n

- Тексты в deck — `LString` `{ru,en,fr}`.
- `localizeDeep` в `BlockView`; UI — `UI[lang]`.
- Смена языка не перемонтирует графики (ключи на значениях).
- Text-swap только на подписях, не на цифрах/осях.

---

## Motion (`src/motion/`)

| Flag | Сейчас | Смысл |
|------|--------|--------|
| `MOTION_BLOCK_RISE` | `true` | Всплытие блоков (`ra-lanes.is-revealed`) |
| `MOTION_DASH_EXIT` | `true` | Уход дашборда |
| `MOTION_TEXT_SWAP` | `true` | Смена языка |
| `MOTION_CHARTS` | `true` | Рост баров |
| `MOTION_CHART_NUMBERS` | `true` | Pop-in подписей после роста |
| `MOTION_NUMBER_POP` | `false` | KPI pop (выкл.) |

---

## Блоки

В `BlockView`:  
`food` `water` `agro` `energy` `pop` `edu` `health` `top-com` `roads` `rails` `ports` `tourism` `import` `investors` `gdp` `debt` `digit` `map` + alt/treemap.

Типографика (192 dpi): секция **24px** · блок 16px · info/source 13px · Arial.  
Заголовки `edu` / `pop` — один стиль (`.edu__title` ≈ `.pop__title`), в ряду top-align.

`food`: `sectionTitle` («Продовольствие и вода») + `headline` (подзаголовок культуры).  
`water`: `headline` («Доступ к воде…») — **подзаголовок**, визуально на линии food.headline, не sectionTitle.  
Рамки-комменты: `food__comment` / `water__comment` (пустой comment → water `--solo`, без пустой колонки).

---

## Сделано / открыто

### Сделано (2026-10-25)

- Мокап-shell touchpanel → React-панель; сетка 54; темы/thumbs.
- +15 стран из папок `Готовы` (карта + блоки), merge в `deck.json` / catalog.
- Два layout-режима (map / full); SEPY; центрирование рядов в полосах.
- `blockFit` для fixed-CSS блоков в узких ячейках.
- Water: не рисовать пустой comment-column.
- Pop title ≈ Edu title + top-align в lane.

### Открыто (по приоритету)

1. **Пустые `comment` у food/water** у map-стран (Алжир и др.) — в PPT рамки с текстом есть, в extract `""`. Дотянуть из PPTX/PDF → deck.
2. **Выравнивание water.headline** с food.headline (не с sectionTitle) в общем ряду.
3. Внутренняя вёрстка energy/food при сильном fit-scale vs эталон PPT (плотность, callout-боксы).
4. Страны каталога без deck (`hasDeck: false`).
5. HTML-темы / EN·FR брошюра; `MOTION_NUMBER_POP` по запросу.

---

## Ограничения

- Storybook + кириллический path → junction `russia-africa`.
- Не менять цифры против PPTX/XML без запроса.
- Коммуникация: коротко, по делу, на русском.
