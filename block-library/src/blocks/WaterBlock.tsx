import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { makeAxisTickPop } from '../motion/AxisTickPop'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { axisLine, plotFoot, tickLine } from './shared/chartAxis'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './WaterBlock.css'
import { TextSwap } from '../motion/TextSwap'
import { useBlockScale } from '../panel/blockScale'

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
      y={py - 10}
      value={`${pct}%`}
      className="water__bar-label"
      width={40}
      height={16}
    />
  )
}

function waterTickLines(label: string): string[] {
  return String(label ?? '')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

function makeWaterTick(u: number) {
  const lineH = Math.max(11, Math.round(15 * u))
  return function AxisTick({
    x = 0,
    y = 0,
    payload,
    index = 0,
  }: {
    x?: string | number
    y?: string | number
    payload?: { value?: string | number }
    index?: number
  }) {
    const nx = typeof x === 'number' ? x : Number(x) || 0
    const ny = typeof y === 'number' ? y : Number(y) || 0
    const lines = waterTickLines(String(payload?.value ?? ''))
    if (!lines.length) return <g />
    const h = lines.length * lineH
    const w = Math.max(128, Math.round(136 * u))
    return (
      <foreignObject x={nx - w / 2} y={ny} width={w} height={h} overflow="visible">
        <div
          className="water__axis-tick chart-num-fo"
          style={{ textAlign: 'center', lineHeight: `${lineH}px`, color: '#000', fontWeight: 400 }}
        >
          {lines.map((line, i) => (
            <div key={i}>
              <NumberPopIn kind="chart" value={line} delayMs={index * 28 + i * 16} />
            </div>
          ))}
        </div>
      </foreignObject>
    )
  }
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
    name: String(b.label ?? '').replace(/\u00a0/g, ' '),
    value: toPercent(b.value),
    color: b.color ?? (b.highlight ? highlightColor : barColor),
  }))
  const u = useBlockScale()
  const { ref: chartRef, chartClass } = useChartEnter(
    bars.map((b) => b.value).join('|'),
  )
  const xTick = useMemo(() => makeWaterTick(u), [u])
  const yTick = useMemo(
    () =>
      makeAxisTickPop({
        fontSize: 15 * u,
        fill: '#000',
        textAnchor: 'end',
        dx: -2,
        height: Math.round(20 * u),
        formatter: (v) => `${v}%`,
      }),
    [u],
  )
  const hasComment = Boolean(comment?.trim())

  return (
    <BlockShell id="water" status={status} width={width} height={height} className="water-block">
      <div className={`water${hasComment ? '' : ' water--solo'}${underSection ? ' water--under-section' : ''}`}>
        <div className="water__main">
          <h3 className="water__headline"><TextSwap text={headline} /></h3>
          <p className="water__caption"><TextSwap text={caption} /></p>

          <div className={`water__chart ${chartClass}`} ref={chartRef}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: Math.max(26, Math.round(30 * u)), right: 6, left: 0, bottom: 2 }}
                barCategoryGap="14%"
                barGap={4}
              >
                <XAxis
                  dataKey="name"
                  interval={0}
                  tick={xTick}
                  height={plotFoot(u)}
                  axisLine={axisLine}
                  tickLine={false}
                  tickMargin={1}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  interval={0}
                  tick={yTick}
                  axisLine={axisLine}
                  tickLine={tickLine}
                  width={42}
                  tickMargin={3}
                />
                <Bar dataKey="value" maxBarSize={64} isAnimationActive={false}>
                  {data.map((d) => (
                    <Cell key={d.color + String(d.value)} fill={d.color} />
                  ))}
                  <LabelList content={PctLabel} />
                </Bar>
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
