import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './DebtBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type DebtCell = {
  name: string
  /** доля ВВП, 0–1; подпись — round, формат 0% */
  value: number
  color: string
  labelColor?: string
}

/** Колонка treemap (родительская группа). */
export type DebtColumn = {
  cells: DebtCell[]
}

export type DebtBlockProps = {
  status?: BlockStatus
  title?: string
  caption: string
  /** слева направо */
  columns: DebtColumn[]
  legend?: string
  legendColor?: string
  note?: string
  source: string
  width?: number | string
}

type Rect = DebtCell & {
  x: number
  y: number
  w: number
  h: number
  extra?: DebtCell[]
}

/** Как в PPTX-treemap: ячейки одного цвета режет белая полоса. */
const MAP_W = 337
const MAP_H = 240
const GAP = 3
/** Уже этой доли карты не хватает на подписи — не дробить колонку, вынести имена наружу. */
const MIN_REST_W = 0.08

function visible(value: number) {
  return value >= 0.001
}

function frame(r: Rect) {
  const x0 = r.x * MAP_W
  const y0 = r.y * MAP_H
  const x1 = (r.x + r.w) * MAP_W
  const y1 = (r.y + r.h) * MAP_H
  const gapX = r.x > 0.004 ? GAP : 0
  const gapY = r.y > 0.004 ? GAP : 0
  const left = x0 + gapX
  const top = y0 + gapY
  const width = x1 - left
  const height = y1 - top
  return {
    left: `${(left / MAP_W) * 100}%`,
    top: `${(top / MAP_H) * 100}%`,
    width: `${(width / MAP_W) * 100}%`,
    height: `${(height / MAP_H) * 100}%`,
  }
}

/**
 * Иерархический treemap как в Excel chartEx:
 * колонки групп слева→направо; внутри группы крупнейший — слева на всю высоту,
 * остальные — столбиком справа (сверху вниз).
 */
function layout(columns: DebtColumn[]): Rect[] {
  const cols = columns
    .map((col) => ({
      cells: [...col.cells]
        .filter((c) => visible(c.value))
        .sort((a, b) => b.value - a.value),
    }))
    .filter((col) => col.cells.length > 0)

  const total = cols.reduce((sum, col) => sum + col.cells.reduce((s, c) => s + c.value, 0), 0)
  if (total <= 0) return []

  const rects: Rect[] = []
  let x = 0
  for (const col of cols) {
    const colSum = col.cells.reduce((s, c) => s + c.value, 0)
    const w = colSum / total
    const [first, ...rest] = col.cells
    if (!first) continue
    if (rest.length === 0) {
      rects.push({ ...first, x, y: 0, w, h: 1 })
    } else {
      const firstW = (w * first.value) / colSum
      const restW = w - firstW
      if (restW < MIN_REST_W) {
        rects.push({ ...first, x, y: 0, w, h: 1, extra: rest })
      } else {
        rects.push({ ...first, x, y: 0, w: firstW, h: 1 })
        const restSum = rest.reduce((s, c) => s + c.value, 0)
        let ry = 0
        for (const cell of rest) {
          const rh = cell.value / restSum
          rects.push({ ...cell, x: x + firstW, y: ry, w: restW, h: rh })
          ry += rh
        }
      }
    }
    x += w
  }
  return rects
}

function pct(value: number) {
  return `${Math.round(value * 100)}%`
}

export function DebtBlock({
  status = 'draft',
  title = 'Финансы',
  caption,
  columns,
  legend = 'Двусторонние кредиты',
  legendColor = '#112C3F',
  note,
  source,
  width = 530,
  height,
}: DebtBlockProps & { height?: number | string }) {
  const rects = layout(columns)
  const { ref: chartRef, chartClass } = useChartEnter(rects.map((r) => r.value).join('|'))

  return (
    <BlockShell
      id="debt"
      status={status}
      width={width}
      height={height ?? 350}
      className="debt-block"
    >
      <div className="debt">
        <h3 className="debt__title"><TextSwap text={title} /></h3>
        <p className="debt__caption"><TextSwap text={caption} /></p>

        <div className={`debt__map ${chartClass}`} ref={chartRef}>
          {rects.map((r, i) => {
            const box = frame(r)
            const narrow = r.w < 0.14
            return (
              <div
                key={i}
                className={`debt__cell${narrow ? ' is-narrow' : ''}`}
                style={{
                  left: box.left,
                  top: box.top,
                  width: box.width,
                  height: box.height,
                  background: r.color,
                  color: r.labelColor ?? '#fff',
                  ['--chart-i' as string]: i,
                }}
              >
                <TextSwap text={r.name} />
                <NumberPopIn kind="chart" value={pct(r.value)} delayMs={i * 40} />
              </div>
            )
          })}
          {rects.flatMap((r, i) =>
            (r.extra ?? []).map((cell, ei) => (
              <span
                key={`x-${i}-${ei}`}
                className="debt__overflow"
                style={{
                  left: `${(r.x + r.w) * 100}%`,
                  top: `${(0.34 + ei * 0.12) * 100}%`,
                }}
              >
                <TextSwap text={`${cell.name.replace(/\.*$/, '')}.`} />
              </span>
            )),
          )}
        </div>

        <div className="debt__legend">
          <i style={{ background: legendColor }} />
          <TextSwap text={legend} />
        </div>

        {note ? <p className="debt__note"><TextSwap text={note} /></p> : null}
        <footer className="debt__source"><TextSwap text={source} /></footer>
      </div>
    </BlockShell>
  )
}
