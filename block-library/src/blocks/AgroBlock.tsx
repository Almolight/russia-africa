import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { makeAxisTickPop } from '../motion/AxisTickPop'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { useChartEnter } from '../motion/useChartEnter'
import { axisLine, plotFoot, tickLine } from './shared/chartAxis'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './AgroBlock.css'
import { TextSwap } from '../motion/TextSwap'
import { useBlockScale } from '../panel/blockScale'

export type AgroSegmentKey = 'production' | 'consumption' | 'processing' | 'export'

export type AgroCrop = {
  name: string
  production: number
  consumption?: number
  processing?: number
  export?: number
}

export type AgroSeries = {
  key: AgroSegmentKey
  label: string
  color: string
}

export type AgroBlockProps = {
  status?: BlockStatus
  title?: string
  subtitle: string
  crops: AgroCrop[]
  series?: AgroSeries[]
  source: string
  width?: number | string
  height?: number | string
  xMax?: number
  /** Деления оси из valAx (Бурунди 0…4, Египет 0…60 шаг 10). */
  xTicks?: number[]
}

const DEFAULT_SERIES: AgroSeries[] = [
  { key: 'production', label: 'Производство', color: '#112C3F' },
  { key: 'consumption', label: 'Потребление и др.', color: '#1E5A82' },
  { key: 'processing', label: 'Переработка', color: '#4190CB' },
  { key: 'export', label: 'Экспорт', color: '#C0DAEE' },
]

type LabelProps = {
  x?: unknown
  y?: unknown
  width?: unknown
  height?: unknown
  value?: unknown
  payload?: Record<string, unknown>
  dataKey?: string
  u?: number
}

function num(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return undefined
}

function segmentValue(value: unknown, payload: Record<string, unknown> | undefined, dataKey?: string) {
  if (payload && dataKey && dataKey in payload) {
    const n = num(payload[dataKey])
    if (n != null) return n
  }
  if (Array.isArray(value) && value.length >= 2) {
    const a = num(value[0])
    const b = num(value[1])
    if (a != null && b != null) return Math.abs(b - a)
  }
  return num(value)
}

function formatAgroQty(n: number): string {
  if (n >= 10) return String(Math.round(n))
  if (n >= 1) {
    const t = Math.round(n * 10) / 10
    return Number.isInteger(t) ? String(t) : t.toFixed(1)
  }
  if (n >= 0.1) return (Math.round(n * 10) / 10).toFixed(1)
  if (n >= 0.01) return (Math.round(n * 100) / 100).toFixed(2)
  return String(Math.round(n * 1000) / 1000)
}

function SegmentLabel({ x, y, width, height, value, payload, dataKey, u = 1 }: LabelProps) {
  const n = segmentValue(value, payload, dataKey)
  const w = num(width) ?? 0
  const h = num(height) ?? 0
  if (n == null || n < 0.0005) return null
  const shown = formatAgroQty(n)
  if (shown === '0' || shown === '0.00') return null
  const need = shown.length * 6.4 * u + 3 * u
  if (w < need || h < 8 * u) return null
  const dark = dataKey === 'export'
  return (
    <ChartNumberSvg
      x={(num(x) ?? 0) + w / 2}
      y={(num(y) ?? 0) + h / 2}
      value={shown}
      className={dark ? 'agro__seg-label agro__seg-label--dark' : 'agro__seg-label'}
      width={Math.max(need, Math.min(w - 1, shown.length * 7 * u + 4 * u))}
      height={Math.max(12 * u, Math.min(h, 16 * u))}
    />
  )
}

export function AgroBlock({
  status = 'draft',
  title = 'Сельское хозяйство',
  subtitle,
  crops,
  series = DEFAULT_SERIES,
  source,
  width = 600,
  height,
  xMax = 4,
  xTicks,
}: AgroBlockProps) {
  // Категория — индекс, не имя: иначе одинаковые подписи сливают ряды.
  const data = crops.map((c, i) => ({
    row: String(i),
    production: c.production ?? 0,
    consumption: c.consumption ?? 0,
    processing: c.processing ?? 0,
    export: c.export ?? 0,
  }))
  const ticks =
    xTicks && xTicks.length > 0
      ? xTicks
      : Array.from({ length: 5 }, (_, i) => Math.round((xMax * i) / 4))
  const u = useBlockScale()
  const tickFs = Math.max(12, 15 * u)
  const tickWidth = Math.max(
    42,
    Math.ceil(String(Math.round(Math.max(0, ...ticks))).length * tickFs * 0.62) + 6,
  )
  const { ref: chartRef, chartClass } = useChartEnter(
    crops
      .map(
        (c) =>
          `${c.production}|${c.consumption ?? 0}|${c.processing ?? 0}|${c.export ?? 0}`,
      )
      .join(';'),
  )
  const xTick = useMemo(
    () =>
      makeAxisTickPop({
        fontSize: tickFs,
        fill: '#000',
        dy: 3,
        height: Math.max(18, Math.round(20 * u)),
        width: tickWidth,
        formatter: (v) => {
          const n = typeof v === 'number' ? v : Number(v)
          if (!Number.isFinite(n)) return String(v ?? '')
          if (Math.abs(n) < 1e-12) return '0'
          if (n >= 10) return String(Math.round(n))
          return n.toFixed(3).replace(/\.?0+$/, '')
        },
      }),
    [tickFs, tickWidth],
  )

  return (
    <BlockShell id="agro" status={status} width={width} height={height} className="agro-block">
      <div className="agro">
        <h3 className="agro__title"><TextSwap text={title} /></h3>
        <p className="agro__subtitle"><TextSwap text={subtitle} /></p>

        <div className="agro__body">
          <ul className="agro__names" aria-hidden>
            {crops.map((c, i) => (
              <li key={i}>
                <TextSwap text={c.name} />
              </li>
            ))}
          </ul>

          <div className={`agro__chart ${chartClass}`} ref={chartRef}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={data}
                margin={{ top: 4 * u, right: 8 * u, left: 4 * u, bottom: 2 }}
                barCategoryGap="8%"
              >
                <XAxis
                  type="number"
                  domain={[0, xMax]}
                  ticks={ticks}
                  interval={0}
                  tick={xTick}
                  height={plotFoot(u)}
                  axisLine={axisLine}
                  tickLine={tickLine}
                  tickMargin={2}
                  padding={{ left: 0, right: 0 }}
                />
                <YAxis
                  type="category"
                  dataKey="row"
                  width={1}
                  tick={false}
                  axisLine={axisLine}
                  tickLine={false}
                  reversed={false}
                />
                {series.map((s) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    stackId="crop"
                    fill={s.color}
                    maxBarSize={48 * u}
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey={s.key}
                      content={(props) => <SegmentLabel {...props} dataKey={s.key} u={u} />}
                    />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul className="agro__legend">
            {series.map((s) => (
              <li key={s.key}>
                <i style={{ background: s.color }} />
                <TextSwap text={s.label} />
              </li>
            ))}
          </ul>
        </div>

        <footer className="agro__source"><TextSwap text={source} /></footer>
      </div>
    </BlockShell>
  )
}
