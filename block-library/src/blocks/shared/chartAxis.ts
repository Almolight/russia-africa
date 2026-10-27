/** Единая линия оси и засечек Recharts (1px, без разной толщины X/Y). */
export const AXIS_STROKE = '#000'
export const AXIS_TICK_FILL = '#000'
export const AXIS_LINE_WIDTH = 1

export const axisLine = {
  stroke: AXIS_STROKE,
  strokeWidth: AXIS_LINE_WIDTH,
  shapeRendering: 'crispEdges' as const,
}

export const tickLine = {
  stroke: AXIS_STROKE,
  strokeWidth: AXIS_LINE_WIDTH,
  shapeRendering: 'crispEdges' as const,
}

/** Высота XAxis (подписи). Не дублировать в margin.bottom — иначе пустой зазор. */
export function plotFoot(u: number) {
  return Math.max(32, Math.round(30 * u))
}
