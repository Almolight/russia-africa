# Handoff · Россия–Африка · интерактивная панель

**Дата:** 2026-10-24  
**Продукт:** hash-роутер панель: главная → страна → тема. Блоки карточек + chrome слайда. Языки RU / EN / FR.

---

## Запуск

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
| `#/c/{countryId}/t/{themeId}` | Тематический экран (брошюра 7 тем) |

Junction: `d:\Projects\russia-africa` → тот же репо. **Storybook не использовать** как основной UI.

**Правило агентов:** `.cursor/rules/communication.mdc` — ответы на русском, строго по делу.

---

## Источники (сверка)

| Файл | Назначение |
|------|------------|
| `Готовы/Россия_Африка_карточки_19_стран_ПСР_рус.pptx` | Страновые карточки → `deck.json` (RU) |
| `Готовы/Россия_Африка_карточки_19_стран_ПСР_англ.pptx` | EN-колода (merge i18n) |
| `Готовы/Россия_Африка_карточки_19_стран_ПСР_фран.pptx` | FR-колода (merge i18n) |
| `Готовы/7_тем_брошюра_для_дашбордов_рус.pptx` | Поясняющие слайды 7 направлений |
| `c:\Users\freed\Downloads\Telegram Desktop\7_тем_брошюра_для_дашбордов_рус.pptx` | Актуальная копия брошюры (~73 MB) |
| `…\7_тем_брошюра_для_дашбордов_рус.pdf` | PDF для пиксель-сверки вёрстки |
| `_deck_analysis/` | extract, merge i18n, BLOCKS.md, slides.json |
| `_deck_analysis/_tz.txt` | ТЗ навигации и справочник направлений |

Данные стран: `block-library/src/data/deck.json` (строки как `{ru,en,fr}`).  
Пайплайн: `extract_deck.py` → `deck_{ru,en,fr}.json` → `merge_i18n_deck.py` → `deck.json`; проверка `verify_i18n.py`.  
Сопоставление стран — **по имени страны**, не по порядку слайдов.  
Не править цифры «на глаз» против XML/PPTX без запроса.

---

## Архитектура панели

```
App.tsx
 └─ PanelApp          hash → Home | CountrySlide | ThemePage
     ├─ HomePage      сетка 19 стран + флаги
     ├─ CountrySlide  192 dpi stage (13.333″×7.5″), chrome + BlockView
     └─ ThemePage     PNG-слайды брошюры @192dpi (`public/themes/pages/`)
```

| Модуль | Путь |
|--------|------|
| Роутинг / футер | `src/panel/PanelApp.tsx` |
| Страна | `src/panel/CountrySlide.tsx` |
| Тема | `src/panel/ThemePage.tsx` + `themePages.ts` |
| Блоки на слайде | `src/panel/BlockView.tsx` |
| Локализация props | `src/panel/localize.ts` (`t`, `localizeDeep`) |
| UI-строки RU/EN/FR | `src/panel/ui.ts` |
| Стили панели / chrome | `src/panel/panel.css` |
| Колода | `src/data/deck.json` |
| Motion flags | `src/motion/enabled.ts` |

**Темы с PNG:** `food` `energy` `logistics` `finance` `info` `urban` `human`  
**Без слайда в брошюре (fallback):** `gov` `tech`  
Рендер: `_deck_analysis/render_theme_pdf.py` → `public/themes/pages/{id}.png`  
Инвентарь/медиа: `_deck_analysis/build_themes_data.py`, `src/data/themesBrochure.json`

### Навигация (актуально)

1. Главная → клик по стране → `#/c/{id}`.
2. Правый столбец направлений → `#/c/{id}/t/{themeId}`.
3. **Футер внизу** (`panel-bar`):
   - главная: только RU / EN / FR;
   - страна / тему: «Главная» (+ «Назад к стране» на теме) + языки.
4. Выпадающий список стран **убран** (не возвращать без запроса).
5. Уход с дашборда (домой / смена страны): общий fade всего слайда (`MOTION_DASH_EXIT`), затем смена роута.

Theme ids в колоде: `food` · `energy` · `logistics` · `finance` · `info` · `gov` · `urban` · `human` · `tech`  
(в брошюре «7 тем» — основные направления; human/tech тоже в справочнике ТЗ).

---

## i18n

- В `deck.json` текстовые поля — `LString`: `{ "ru", "en", "fr" }`.
- Рендер: `localizeDeep(block.props, lang)` в `BlockView`; chrome/UI — `t(...)` / `UI[lang]`.
- Смена языка **не** перемонтирует графики: ключи/`useChartEnter` завязаны на **значения**, не на переводы имён.
- Заголовок портов: `{ru:"Порты", en:"Ports", fr:"Ports"}` (раньше был захардкожен только RU в extract).

---

## Chrome странового слайда

- Сайдбар `#112C3F`, подписи направлений `#C0DAEE` (accent1 + lumMod/lumOff из PPT).
- Разделители разделов (`.stage-rule`):
  - основная линия на белом: цвет `#112C3F`, **ромб только слева** (внешний край);
  - отрезок на сайдбаре: белый, **ромб только справа**;
  - **у разрыва ромбов нет**; ромб ~9px;
  - константы сайдбар-отрезка: `SIDE_RULE_INSET = 0.0905″`, `SIDE_RULE_W = 2.114″`.
- Stage: `ppi: 192`, scale fit в viewport.

---

## Motion (`src/motion/`)

| Flag | Сейчас | Смысл |
|------|--------|--------|
| `MOTION_BLOCK_RISE` | `true` | Всплытие блоков / chrome при входе на страну |
| `MOTION_DASH_EXIT` | `true` | Уход **всего** дашборда разом (opacity + лёгкий Y/blur) |
| `MOTION_TEXT_SWAP` | `true` | Text-swap при смене RU/EN/FR |
| `MOTION_CHARTS` | `true` | Рост баров / recharts |
| `MOTION_CHART_NUMBERS` | `true` | Pop-in подписей **после** роста графика |
| `MOTION_NUMBER_POP` | `false` | Pop-in KPI (код есть, выкл.) |
| `CHART_ANIM_MS` | `650` | = `--chart-grow-dur` |

**Вход:** блок → график → подписи. Таймлайн: `data-reveal-at` на `.stage` + `motion/timing.ts`.  
Recharts: оси сразу, серии после rise (`chartOn`). CSS-бары: `.t-chart-grow` / `.is-chart-in`.

**Смена языка (TextSwap):** только тексты на карточках (заголовки, info, note, source, KPI-лейблы, benchmark-лейблы, chrome title/dirs).  
**Не** анимировать: цифры, годы, ранги, легенды/подписи/единицы осей графиков, категории баров.  
`NumberPopIn` после первого показа **не** переигрывается при смене `value` (язык).

**Уход:** `PanelApp` держит `viewCountry` до конца exit → `dash-exit.css` на `.stage-sizer` → затем Home / новая страна.

---

## Блоки на слайде

В `BlockView` уже подключены (status `approved` в панели):  
`food` `water` `agro` `energy` `pop` `edu` `health` `top-com` `roads` `rails` `ports` `tourism` `import` `investors` `gdp` `debt` + alt/digit/treemap.

Галерея `#/gallery` — для поэлементной сверки блоков.

Типографика (ориентир 192 dpi): секция 24px · заголовок блока 16px · info/source/оси 13px · **Arial**.

---

## Сделано недавно / дальше

### Сделано

- EN/FR влиты в `deck.json`, тексты и оси сверены (`verify_i18n`).
- Text-swap на карточках; без анимации страницы/графиков/цифр.
- Общий exit дашборда (`MOTION_DASH_EXIT`).
- Правки вёрстки/i18n: Эритрея (energy/top-com), Маврикий (tourism/KPI/edu/pop).
- Заголовок «Порты» → LString EN/FR.

### Дальше (по запросу)

- HTML-вёрстка тем из `themesBrochure.json` / EN·FR брошюры / слайды `gov`·`tech`.
- KPI number-pop (`MOTION_NUMBER_POP`).
- Дозаливка редких блоков/стран из PPTX при QA.
- Спрятать meta-бейджи `BlockShell` вне галереи (в панели уже `approved`).

---

## Ограничения

- Storybook + кириллический path = broken → junction `russia-africa`.
- Не менять данные графиков против PPTX/XML без явного запроса.
- pdf2htmlEX / растр графиков — только для текста/вёрстки, не для series.
- Коммуникация: коротко, по делу, на русском.
