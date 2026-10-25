import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './WaterBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type WaterBar = {
  label: string
  /** 0–1 или уже в процентах 0–100 */
  value: number
  color?: string
  highlight?: boolean
}

export type WaterBlockProps = {
  status?: BlockStatus
  /** Напр. «Доступ к воде – низкий» */
  headline: string
  caption: string
  bars: WaterBar[]
  comment: string
  source: string
  commentColor?: string
  /** Цвет обычных столбцов */
  barColor?: string
  /** Цвет выделенной страны */
  highlightColor?: string
  width?: number | string
  height?: number | string
  /** Ряд с food.sectionTitle: заголовок на линии food.headline, не sectionTitle. */
  underSection?: boolean
}

type LabelProps = {
  x?: unknown
  y?: unknown
  width?: unknown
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

function PctLabel({ x, y, width: w, value }: LabelProps) {
  const n = num(value)
  if (n == null) return null
  const pct = n <= 1 ? Math.round(n * 100) : Math.round(n)
  const px = num(x) ?? 0
  const py = num(y) ?? 0
  const pw = num(w) ?? 0
  return (
    <ChartNumberSvg
      x={px + pw / 2}
      y={py - 20}
      value={`${pct}%`}
      className="water__bar-label"
      width={48}
      height={20}
    />
  )
}

function AxisTick({
  x = 0,
  y = 0,
  payload,
}: {
  x?: number
  y?: number
  payload?: { value?: string }
}) {
  const lines = String(payload?.value ?? '').split('\n')
  return (
    <text
      x={x}
      y={y + 12}
      textAnchor="middle"
      className="water__axis-tick"
    >
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : 13}>
          {line}
        </tspan>
      ))}
    </text>
  )
}

function toPercent(v: number) {
  return v <= 1 ? v * 100 : v
}

export function WaterBlock({
  status = 'draft',
  headline,
  caption,
  bars,
  comment,
  source,
  commentColor = '#D9E9F5',
  barColor = '#8CBCE0',
  highlightColor = '#4190CB',
  width = 560,
  height,
  underSection = false,
}: WaterBlockProps) {
  const data = bars.map((b) => ({
    name: b.label,
    value: toPercent(b.value),
    color: b.color ?? (b.highlight ? highlightColor : barColor),
  }))
  const { ref: chartRef, chartOn, charts, anim } = useChartEnter(
    bars.map((b) => b.value).join('|'),
  )
  const hasComment = Boolean(comment?.trim())

  return (
    <BlockShell id="water" status={status} width={width} height={height} className="water-block">
      <div className={`water${hasComment ? '' : ' water--solo'}${underSection ? ' water--under-section' : ''}`}>
        <div className="water__main">
          <h3 className="water__headline"><TextSwap text={headline} /></h3>
          <p className="water__caption"><TextSwap text={caption} /></p>

          <div className="water__chart" ref={chartRef}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 32, right: 8, left: 0, bottom: 32 }}
                barCategoryGap="14%"
                barGap={4}
              >
                <XAxis
                  dataKey="name"
                  interval={0}
                  tick={<AxisTick />}
                  axisLine={{ stroke: '#111', strokeWidth: 1 }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  interval={0}
                  tick={{
                    fontSize: 13,
                    fill: '#111',
                    fontFamily: 'Arial, Helvetica, sans-serif',
                  }}
                  axisLine={{ stroke: '#111', strokeWidth: 1 }}
                  tickLine={{ stroke: '#111', strokeWidth: 1 }}
                  width={40}
                  tickMargin={3}
                  tickFormatter={(v) => `${v}%`}
                />
                {chartOn || !charts ? (
                  <Bar dataKey="value" maxBarSize={72} {...anim}>
                    {data.map((d) => (
                      <Cell key={d.color + String(d.value)} fill={d.color} />
                    ))}
                    <LabelList content={(props) => <PctLabel {...props} />} />
                  </Bar>
                ) : null}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <footer className="water__source"><TextSwap text={source} /></footer>
        </div>

        {hasComment ? (
          <aside className="water__comment" style={{ background: commentColor }}>
            <TextSwap text={comment} />
          </aside>
        ) : null}
      </div>
    </BlockShell>
  )
}
