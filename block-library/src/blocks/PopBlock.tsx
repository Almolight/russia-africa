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
    dy: textAnchor === 'middle' ? 8 : 0,
  })
}

function SegLabel({
  x,
  y,
  width,
  height,
  value,
  decimals = 0,
}: {
  x?: unknown
  y?: unknown
  width?: unknown
  height?: unknown
  value?: unknown
  decimals?: number
}) {
  const h = px(height)
  const raw = Number(value)
  const text = decimals > 0 ? raw.toFixed(decimals) : String(Math.round(raw))
  if (!Number.isFinite(raw) || Number(text) <= 0 || h < 2) return <g />
  return (
    <ChartNumberSvg
      x={px(x) + px(width) / 2}
      y={px(y) + h / 2}
      value={text}
      className="pop__seg-label"
      width={decimals > 0 ? 42 : 36}
      height={Math.max(12, Math.min(h, 20))}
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
  const { ref: chartRef, seriesHide, anim } = useChartEnter(years.map((y) => y.year).join('|'))
  const u = useBlockScale()
  const narrow = variant === 'narrow'
  const canvasW = typeof width === 'number' ? width : Math.round(675 * u)
  const canvasH = typeof height === 'number' ? height : Math.round(346 * u)
  const chartTop = Math.round(68 * u)
  const sourceH = Math.round(28 * u)
  const chartH = Math.max(Math.round(140 * u), canvasH - chartTop - sourceH)
  const legendW = narrow ? Math.round(canvasW * 0.385) : Math.round(348 * u)
  const chartW = narrow ? canvasW - legendW : Math.round(320 * u)

  return (
    <BlockShell
      id="pop"
      status={status}
      width={width}
      height={narrow ? height : undefined}
      className="pop-block"
    >
      <div className={narrow ? 'pop pop--narrow' : 'pop'} style={narrow ? { width: canvasW, height: canvasH } : undefined}>
        <h3 className="pop__title"><TextSwap text={title} /></h3>
        <p className="pop__sub"><TextSwap text={subtitle} /></p>
        <p className="pop__unit pop__unit--mln">{yUnit}</p>
        <p className="pop__unit pop__unit--age" style={narrow ? { left: chartW - 70 * u } : undefined}>
          {ageUnit}
        </p>

        <div
          className="pop__chart"
          ref={chartRef}
          style={narrow ? { left: 0, top: chartTop, width: chartW, height: chartH } : undefined}
        >
          <ComposedChart
            width={chartW}
            height={narrow ? chartH : Math.round(220 * u)}
            data={data}
            margin={{ top: 20 * u, right: 2, bottom: 2, left: 16 * u }}
            barCategoryGap="14%"
            barGap={0}
          >
            <XAxis
              dataKey="year"
              height={Math.round(22 * u)}
              tick={axisTick(u, 'middle')}
              axisLine={{ stroke: '#000', strokeWidth: 1 }}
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
              tick={axisTick(u, 'end')}
              axisLine={{ stroke: '#000', strokeWidth: 1 }}
              tickLine={{ stroke: '#000', strokeWidth: 1 }}
              tickMargin={2}
            />
            <YAxis
              yAxisId="age"
              orientation="right"
              width={Math.round(46 * u)}
              domain={[0, ageMax]}
              ticks={ageTicks}
              interval={0}
              tick={axisTick(u, 'start')}
              axisLine={{ stroke: '#000', strokeWidth: 1 }}
              tickLine={{ stroke: '#000', strokeWidth: 1 }}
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
                hide={seriesHide}
                {...anim}
              >
                {!seriesHide && s.showLabel ? (
                  <LabelList dataKey={s.key} content={(p) => <SegLabel {...p} decimals={s.decimals ?? 0} />} />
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
          style={
            narrow
              ? { left: chartW, top: chartTop, width: legendW, height: chartH }
              : undefined
          }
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
