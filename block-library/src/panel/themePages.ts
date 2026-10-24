/** Поясняющие слайды из брошюры «7 тем» (PDF→PNG @192dpi). */
export const THEME_PAGE_SRC: Record<string, string> = {
  food: '/themes/pages/food.png',
  energy: '/themes/pages/energy.png',
  logistics: '/themes/pages/logistics.png',
  finance: '/themes/pages/finance.png',
  info: '/themes/pages/info.png',
  urban: '/themes/pages/urban.png',
  human: '/themes/pages/human.png',
}

/** Размер слайда брошюры (дюймы) — как в PPTX/PDF. */
export const THEME_SLIDE = {
  wIn: 15.0486,
  hIn: 8.4653,
  ppi: 192,
} as const
