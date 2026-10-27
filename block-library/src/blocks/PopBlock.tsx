import { useMemo } from 'react'
import {
  Bar,
  ComposedChart,
  LabelList,
  Line,
  XAxis,
  YAxis,
} from 'recharts'
import { makeAxisTickPop } from '../motion/AxisTickPop'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { useChartEnter } from '../motion/useChartEnter'
import { axisLine, tickLine } from './shared/chartAxis'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './PopBlock.css'
import { TextSwap } from '../motion/TextSwap'
import { useBlockScale } from '../panel/blockScale'

export type PopSeriesKey = 'under15' | 'mid' | 'over60'

export type PopSeries = {
  key: PopSeriesKey
  name: string
  color: string
  /** false — в XML у серии dLbls/delete (60+ на Бурунди) */
  showLabel: boolean
  /** знаков после запятой, numFmt #,##0 / #,##0.0 на значении в млн */
  decimals?: number
}

export type PopYear = {
  year: string
  /** млн чел. (в XML — тысячи, dispUnits = thousands) */
  under15: number
  mid: number
  over60: number
  /** медианный возраст, лет — правая ось */
  medianAge: number
}

export type PopBlockProps = {
  status?: BlockStatus
  title?: string
  subtitle: string
  /** снизу → вверх, как series idx 0…2 */
  series: PopSeries[]
  years: PopYear[]
  medianName?: string
  medianColor?: string
  yUnit?: string
  ageUnit?: string
  /** левая ось, млн чел. */
  yMax?: number
  yTicks?: number[]
  /** правая ось, лет */
  ageMax?: number
  ageTicks?: number[]
  source: string
  width?: number | string
  height?: number | string
  /** wide — холст Бурунди 675×346; narrow — группа ~2″ (страны с картой) */
  variant?: 'wide' | 'narrow'
  /** Кегль подписей сегментов (px при --u=1). Только точечные страны. */
  segLabelPx?: number
}

function px(v: unknown) {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

function axisTick(u: number, textAnchor: 'start' | 'middle' | 'end' = 'middle') {
  return makeAxisTickPop({
    fontSize: 15 * u,
    fill: '#000',
    textAnchor,
    height: Math.round(20 * u),
    dx: textAnchor === 'end' ? -2 : textAnchor === 'start' ? 2 : 0,
    dy: textAnchor === 'middle' ? 2 : 0,
  })
}

function SegLabel({
  x,
  y,
  width,
  height,
  value,
  decimals = 0,
  ink = false,
  minH = 14,
}: {
  x?: unknown
  y?: unknown
  width?: unknown
  height?: unknown
  value?: unknown
  decimals?: number
  /** тёмный текст на светлом сегменте 60+ */
  ink?: boolean
  minH?: number
}) {
  const h = px(height)
  const raw = Number(value)
  const text = decimals > 0 ? raw.toFixed(decimals) : String(Math.round(raw))
  if (!Number.isFinite(raw) || Number(text) <= 0 || h < minH) return <g />
  return (
    <ChartNumberSvg
      x={px(x) + px(width) / 2}
      y={px(y) + h / 2}
      value={text}
      className={ink ? 'pop__seg-label pop__seg-label--ink' : 'pop__seg-label'}
      width={decimals > 0 ? 48 : 40}
      height={Math.max(16, Math.min(h, 22))}
      style={{ fontWeight: 400 }}
    />
  )
}

export function PopBlock({
  status = 'draft',
  title = 'Население',
  subtitle,
  series,
  years,
  medianName = 'Медианный возраст, лет (пр. ось)',
  yUnit = 'млн чел.',
  ageUnit = 'лет',
  yMax = 30,
  yTicks = [0, 10, 20, 30],
  ageMax = 45,
  ageTicks = [0, 10, 20, 30, 40],
  source,
  width = 675,
  height = 346,
  variant = 'wide',
  segLabelPx,
}: PopBlockProps) {
  const data = years.map((y) => ({
    year: y.year,
    under15: y.under15,
    mid: y.mid,
    over60: y.over60,
    medianAge: y.medianAge,
  }))
  const legend = [...series].reverse()
  /** На слайде линия всегда чёрная (в XML часто светлый цвет серии). */
  const lineColor = '#000000'
  const { ref: chartRef, seriesHide, anim, chartClass } = useChartEnter(years.map((y) => y.year).join('|'))
  const u = useBlockScale()
  const tickX = useMemo(() => axisTick(u, 'middle'), [u])
  const tickMln = useMemo(() => axisTick(u, 'end'), [u])
  const tickAge = useMemo(() => axisTick(u, 'start'), [u])
  const narrow = variant === 'narrow'
  const canvasW = typeof width === 'number' ? width : Math.round(675 * u)
  const canvasH = typeof height === 'number' ? height : Math.round(346 * u)
  const chartTop = Math.round((narrow ? 62 : 88) * u)
  const sourceH = Math.round(28 * u)
  const chartH = Math.max(Math.round(140 * u), canvasH - chartTop - sourceH)
  const legendW = narrow
    ? Math.round(canvasW * 0.385)
    : Math.min(Math.round(348 * u), Math.round(canvasW * 0.48))
  const chartW = Math.max(Math.round(140 * u), canvasW - legendW)

  return (
    <BlockShell
      id="pop"
      status={status}
      width={width}
      height={narrow ? height : undefined}
      className="pop-block"
    >
      <div
        className={narrow ? 'pop pop--narrow' : 'pop'}
        style={
          segLabelPx
            ? { ['--pop-seg-fs' as string]: `calc(${segLabelPx}px * var(--u, 1))` }
            : undefined
        }
      >
        <h3 className="pop__title"><TextSwap text={title} /></h3>
        <p className="pop__sub"><TextSwap text={subtitle} /></p>
        <p className="pop__unit pop__unit--mln">{yUnit}</p>
        <p className="pop__unit pop__unit--age" style={{ left: Math.max(0, chartW - 70 * u) }}>
          {ageUnit}
        </p>

        <div
          className={`pop__chart ${chartClass}`}
          ref={chartRef}
          style={{ left: 0, top: chartTop, width: chartW, height: chartH }}
        >
          <ComposedChart
            width={chartW}
            height={chartH}
            data={data}
            margin={{ top: 20 * u, right: 2, bottom: 2, left: 16 * u }}
            barCategoryGap="14%"
            barGap={0}
          >
            <XAxis
              dataKey="year"
              height={Math.max(22, Math.round(22 * u))}
              tick={tickX}
              axisLine={axisLine}
              tickLine={false}
              tickMargin={2}
              interval={0}
            />
            <YAxis
              yAxisId="mln"
              width={Math.round(50 * u)}
              domain={[0, yMax]}
              ticks={yTicks}
              interval={0}
              tick={tickMln}
              axisLine={axisLine}
              tickLine={tickLine}
              tickMargin={2}
            />
            <YAxis
              yAxisId="age"
              orientation="right"
              width={Math.round(46 * u)}
              domain={[0, ageMax]}
              ticks={ageTicks}
              interval={0}
              tick={tickAge}
              axisLine={axisLine}
              tickLine={tickLine}
              tickMargin={2}
            />
            {series.map((s) => (
              <Bar
                key={s.key}
                yAxisId="mln"
                dataKey={s.key}
                stackId="age"
                fill={s.color}
                maxBarSize={narrow ? 64 : 78}
                isAnimationActive={false}
              >
                {s.showLabel ? (
                  <LabelList
                    dataKey={s.key}
                    content={(p) => (
                      <SegLabel
                        {...p}
                        decimals={s.decimals ?? 0}
                        ink={s.color.toUpperCase() === '#C0DAEE'}
                        minH={segLabelPx ? 8 : 14}
                      />
                    )}
                  />
                ) : null}
              </Bar>
            ))}
            <Line
              yAxisId="age"
              dataKey="medianAge"
              stroke={lineColor}
              strokeWidth={3}
              dot={{ r: 3.2, fill: lineColor, stroke: lineColor }}
              activeDot={false}
              hide={seriesHide}
              {...anim}
              legendType="none"
            />
          </ComposedChart>
        </div>

        <ul
          className="pop__legend"
          style={{ left: chartW, top: chartTop, width: legendW, height: chartH }}
        >
          {legend.map((s) => (
            <li key={s.key}>
              <i className="pop__swatch" style={{ background: s.color }} />
              <TextSwap text={s.name} />
            </li>
          ))}
          <li>
            <span className="pop__line-key" style={{ color: lineColor }}>
              <i />
              <b />
            </span>
            <TextSwap text={medianName} />
          </li>
        </ul>

        <footer className="pop__source"><TextSwap text={source} /></footer>
      </div>
    </BlockShell>
  )
}
