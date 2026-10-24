# Библиотека блоков (Россия–Африка)

Просмотр и ручная правка React-блоков, адаптируемых из PPTX.

## Запуск

```bash
cd block-library
npm install
npm run dev
```

Открой **http://127.0.0.1:5173/** — галерея всех блоков.

> Storybook на этом проекте падает с `importers[path] is not a function`
> (баг Vite-builder + путь с кириллицей/`Россия - Африка`).  
> Для работы используем обычный Vite — тот же UI галереи.

## Как править блок

1. Открой галерею в браузере.
2. Правишь файл в `src/blocks/…` (hot reload).
3. Статус на карточке: `draft` → `review` → `approved` (prop `status`).

## Структура

```
src/
  blocks/           # компоненты блоков
  data/catalog.ts   # реестр блоков из PPTX
  data/samples/     # тестовые данные
  pages/GalleryPage.tsx
```

## Добавить новый блок

1. Компонент в `src/blocks/`
2. Данные в `src/data/samples/`
3. Вставить в `src/pages/GalleryPage.tsx`
4. Строка в `src/data/catalog.ts`
