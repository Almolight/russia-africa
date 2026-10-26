/** Всплытие блоков / хрома слайда. */
export const MOTION_BLOCK_RISE = true

/** Уход дашборда целиком (все блоки разом). */
export const MOTION_DASH_EXIT = true

/** Number pop-in у KPI-метрик (пока выкл., код сохранён). */
export const MOTION_NUMBER_POP = false

/** Рост баров / pie / line. */
export const MOTION_CHARTS = true

/** Number pop-in у подписей на графиках (после роста). */
export const MOTION_CHART_NUMBERS = true

/** Длительность анимации графика (совпадает с recharts / --chart-grow-dur). */
export const CHART_ANIM_MS = 720

/**
 * Доп. пауза к chartEnterOffsetMs (старт ближе к концу rise, не mid).
 */
export const CHART_AFTER_BLOCK_MS = 40

/** Text-swap при смене RU/EN/FR. */
export const MOTION_TEXT_SWAP = true

/** @deprecated используй MOTION_BLOCK_RISE */
export const MOTION_ENABLED = MOTION_BLOCK_RISE
