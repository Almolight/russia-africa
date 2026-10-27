/**
 * «Родной» размер блоков при 192 PPI — как в CSS / группах шаблона Бурунди.
 * Узкие ячейки новых стран (карта слева) масштабируем fit-scale, иначе fixed-px CSS вылезает.
 */
/** Эталонный холст заголовка блока — один кегль на слайде, не от ширины типа. */
export const TITLE_REF_W = 606
export const TITLE_REF_H = 350

export const BLOCK_DESIGN: Record<string, { w: number; h: number }> = {
  edu: { w: 536, h: 350 },
  pop: { w: 675, h: 346 },
  food: { w: 522, h: 357 },
  water: { w: 526, h: 357 },
  energy: { w: 1177, h: 350 },
  agro: { w: 606, h: 357 },
  'top-com': { w: 606, h: 350 },
  health: { w: 606, h: 350 },
  roads: { w: 492, h: 338 },
  rails: { w: 492, h: 338 },
  ports: { w: 606, h: 371 },
  /** CSS-холст ~1260 (Коморы/Кот-д’Ивуар); 770 давало --u>1 и панель налезала на pie */
  tourism: { w: 1260, h: 350 },
  /** CSS-холст Малави/Габон 527×350, не 606 как agro/health */
  gdp: { w: 527, h: 350 },
  debt: { w: 606, h: 350 },
  import: { w: 606, h: 350 },
  investors: { w: 606, h: 350 },
  'top-com-alt': { w: 606, h: 350 },
  'rails-alt': { w: 576, h: 354 },
  'food-alt': { w: 606, h: 350 },
  'agro-alt': { w: 606, h: 350 },
  'str-econ': { w: 606, h: 350 },
  islands: { w: 602, h: 345 },
}

/** Типы, где геометрия уже в дюймах/box (не фиксированный CSS-макет). */
const BOX_NATIVE = new Set([
  'map',
  'digit',
  'treemap-cell',
  'ports-alt',
])

/**
 * Узкий pop (страны с картой, группа ~2″×1.63″).
 * Холст Бурунди 675×346 здесь сжимает график; рисуем на высоте группы
 * и ширине, которая после fit заполняет ячейку.
 */
const NARROW_POP_IN = 2.6

export function blockFit(
  type: string,
  boxW: number,
  boxH: number,
  native?: { w: number; h: number },
): { designW: number; designH: number; scale: number } {
  // Координаты digit — дюймы × 192 PPI. Ячейка уже холста, без scale контент вылезает.
  if (type === 'digit' && native && native.w > 0 && native.h > 0 && boxW > 0 && boxH > 0) {
    const designW = Math.max(1, Math.round(native.w * 192))
    const designH = Math.max(1, Math.round(native.h * 192))
    const scale = Math.min(boxW / designW, boxH / designH)
    return { designW, designH, scale: scale > 0 ? scale : 1 }
  }
  if (type === 'pop' && native && native.w > 0 && native.w < NARROW_POP_IN && boxW > 0 && boxH > 0) {
    const designH = Math.max(1, Math.round(native.h * 192))
    const designW = Math.max(boxW, Math.round((boxW * designH) / boxH))
    const scale = Math.min(boxW / designW, boxH / designH)
    return { designW, designH, scale: scale > 0 ? scale : 1 }
  }
  if (BOX_NATIVE.has(type) || !BLOCK_DESIGN[type]) {
    return { designW: boxW, designH: boxH, scale: 1 }
  }
  const { w: designW, h: designH } = BLOCK_DESIGN[type]
  const scale = Math.min(boxW / designW, boxH / designH)
  return { designW, designH, scale: scale > 0 ? scale : 1 }
}
