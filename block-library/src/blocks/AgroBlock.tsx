import {
  Bar,
  BarChart,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './AgroBlock.css'
import { TextSwap } from '../motion/TextSwap'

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
}

function num(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return undefined
}

function SegmentLabel({ x, y, width, height, value }: LabelProps) {
  const n = num(value)
  const w = num(width) ?? 0
  const h = num(height) ?? 0
  if (n == null || n < 0.5) return null
  const shown = Math.round(n)
  if (shown <= 0 || w < 14) return null
  return (
    <ChartNumberSvg
      x={(num(x) ?? 0) + w / 2}
      y={(num(y) ?? 0) + h / 2}
      value={String(shown)}
      className="agro__seg-label"
      width={Math.max(28, Math.min(w, 48))}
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
  const { ref: chartRef, chartOn, charts, anim } = useChartEnter(
    crops.map((c) => `${c.consumption}|${c.processing ?? 0}|${c.export ?? 0}`).join(';'),
  )

  return (
    <BlockShell id="agro" status={status} width={width} className="agro-block">
      <div className="agro">
        <h3 className="agro__title"><TextSwap text={title} /></h3>
        <p className="agro__subtitle"><TextSwap text={subtitle} /></p>

        <div className="agro__body">
          <ul className="agro__names" aria-hidden>
            {crops.map((c, i) => (
              <li key={i}>
                <span>{c.name}</span>
              </li>
            ))}
          </ul>

          <div className="agro__chart" ref={chartRef}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={data}
                margin={{ top: 6, right: 8, left: 0, bottom: 4 }}
                barCategoryGap="12%"
              >
                <XAxis
                  type="number"
                  domain={[0, xMax]}
                  ticks={ticks}
                  interval={0}
                  tick={{
                    fontSize: 13,
                    fill: '#111',
                    fontFamily: 'Arial, Helvetica, sans-serif',
                  }}
                  axisLine={{ stroke: '#111', strokeWidth: 1 }}
                  tickLine={{ stroke: '#111', strokeWidth: 1 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={1}
                  tick={false}
                  axisLine={{ stroke: '#111', strokeWidth: 1.25 }}
                  tickLine={false}
                />
                {chartOn || !charts
                  ? series.map((s) => (
                      <Bar
                        key={s.key}
                        dataKey={s.key}
                        stackId="crop"
                        fill={s.color}
                        maxBarSize={48}
                        {...anim}
                      >
                        <LabelList content={(props) => <SegmentLabel {...props} />} />
                      </Bar>
                    ))
                  : null}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <ul className="agro__legend">
            {series.map((s) => (
              <li key={s.key}>
                <i style={{ background: s.color }} />
                {s.label}
              </li>
            ))}
          </ul>
        </div>

        <footer className="agro__source"><TextSwap text={source} /></footer>
      </div>
    </BlockShell>
  )
}
