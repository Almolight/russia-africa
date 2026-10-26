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

export type AgroSegmentKey = 'consumption' | 'processing' | 'export'

export type AgroCrop = {
  name: string
  consumption: number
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
  { key: 'consumption', label: 'Потребление и др.', color: '#112C3F' },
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

function SegmentLabel({ x, y, width, height, value, payload, dataKey }: LabelProps) {
  const n = segmentValue(value, payload, dataKey)
  const w = num(width) ?? 0
  const h = num(height) ?? 0
  if (n == null || n < 0.5) return null
  const shown = Math.round(n)
  if (shown <= 0 || w < 4) return null
  return (
    <ChartNumberSvg
      x={(num(x) ?? 0) + w / 2}
      y={(num(y) ?? 0) + h / 2}
      value={String(shown)}
      className="agro__seg-label"
      width={Math.max(22, Math.min(w, 48))}
      height={Math.max(16, Math.min(h, 22))}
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
  // Recharts vertical layout: first row at bottom → reverse so Маниока сверху
  const data = [...crops].reverse().map((c) => ({
    name: c.name,
    consumption: c.consumption ?? 0,
    processing: c.processing ?? 0,
    export: c.export ?? 0,
  }))
  const ticks =
    xTicks && xTicks.length > 0
      ? xTicks
      : Array.from({ length: 5 }, (_, i) => Math.round((xMax * i) / 4))
  const u = useBlockScale()
  const { ref: chartRef, chartClass } = useChartEnter(
    crops.map((c) => `${c.consumption}|${c.processing ?? 0}|${c.export ?? 0}`).join(';'),
  )
  const xTick = useMemo(
    () =>
      makeAxisTickPop({
        fontSize: 15 * u,
        fill: '#111',
        dy: 2,
        height: Math.round(16 * u),
      }),
    [u],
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
                margin={{ top: 4 * u, right: 16 * u, left: 12 * u, bottom: 2 }}
                barCategoryGap="12%"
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
                  dataKey="name"
                  width={1}
                  tick={false}
                  axisLine={axisLine}
                  tickLine={false}
                />
                {series.map((s) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    stackId="crop"
                    fill={s.color}
                    maxBarSize={36 * u}
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey={s.key}
                      content={(props) => <SegmentLabel {...props} dataKey={s.key} />}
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
