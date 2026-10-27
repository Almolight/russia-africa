import { Line, LineChart, ReferenceArea, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import { makeAxisTickPop } from '../motion/AxisTickPop'
import { useChartEnter } from '../motion/useChartEnter'
import { AXIS_TICK_FILL, axisLine, plotFoot, tickLine } from './shared/chartAxis'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './GdpBlock.css'
import { TextSwap } from '../motion/TextSwap'
import { useBlockScale } from '../panel/blockScale'

export type GdpSeries = {
  name: string
  color: string
  /** по годам years; null — точки нет */
  values: (number | null)[]
}

export type GdpBand = {
  x: number
  y: number
  w: number
  h: number
  color?: string
}

export type GdpBlockProps = {
  status?: BlockStatus
  title?: string
  years: string[]
  series: GdpSeries[]
  band?: GdpBand
  /** абзацы комментария */
  note: string[]
  source: string
  yMax?: number
  width?: number | string
  height?: number | string
}

/** PPTX даёт три близких синих; на экране — золото / синий / чёрный. */
const LINE_COLORS = ['#C79A52', '#1A6BB5', '#111111'] as const

function lineColor(i: number, fallback: string) {
  return LINE_COLORS[i] ?? fallback
}

function GdpYearTick({
  x,
  y,
  payload,
  fontSize,
}: {
  x?: string | number
  y?: string | number
  payload?: { value?: string | number }
  fontSize: number
}) {
  const px = x == null ? NaN : Number(x)
  const py = y == null ? NaN : Number(y)
  if (!Number.isFinite(px) || !Number.isFinite(py) || payload?.value == null) return null
  return (
    <text
      x={px}
      y={py}
      dy={5}
      textAnchor="end"
      transform={`rotate(-90 ${px} ${py})`}
      fill={AXIS_TICK_FILL}
      fontSize={fontSize}
      fontFamily="Arial, Helvetica, sans-serif"
    >
      {payload.value}
    </text>
  )
}

/** Серая зона PPTX — прогноз 2026–2031. */
function bandYears(years: string[]): [string, string] | null {
  const a = years.indexOf('2026')
  const last = years[years.length - 1]
  const b = years.indexOf('2031')
  const end = b >= 0 ? years[b]! : last
  if (a >= 0 && end && years.indexOf(end) > a) return [years[a]!, end]
  if (years.length < 2) return null
  const i1 = Math.max(0, Math.round(years.length * 0.45))
  return [years[i1]!, years[years.length - 1]!]
}

export function GdpBlock({
  status = 'draft',
  title = 'Темпы роста ВВП',
  years,
  series,
  band,
  note,
  source,
  yMax = 5,
  width = 527,
  height,
}: GdpBlockProps) {
  const ticks = Array.from({ length: yMax + 1 }, (_, i) => i)
  const rows = years.map((year, i) => {
    const row: Record<string, string | number | null> = { year }
    series.forEach((s, si) => {
      row[`s${si}`] = s.values[i] ?? null
    })
    return row
  })
  const u = useBlockScale()
  const shade = band ? bandYears(years) : null
  const { ref: chartRef, seriesHide, anim } = useChartEnter(years.join('|'))

  return (
    <BlockShell id="gdp" status={status} width={width} height={height} className="gdp-block">
      <div className="gdp">
        <h3 className="gdp__title"><TextSwap text={title} /></h3>

        <div className="gdp__main">
          <div className="gdp__chart-row">
            <div className="gdp__chart" ref={chartRef}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={rows}
                  margin={{ top: 10 * u, right: 6 * u, bottom: 2, left: 0 }}
                >
                  {shade ? (
                    <ReferenceArea
                      x1={shade[0]}
                      x2={shade[1]}
                      fill={band?.color ?? '#E8E8E8'}
                      fillOpacity={1}
                      ifOverflow="visible"
                    />
                  ) : null}
                  <XAxis
                    dataKey="year"
                    interval={0}
                    minTickGap={0}
                    tickLine={false}
                    axisLine={axisLine}
                    tick={(props) => (
                      <GdpYearTick {...props} fontSize={Math.max(8, 9.5 * u)} />
                    )}
                    height={plotFoot(u)}
                    tickMargin={2}
                  />
                  <YAxis
                    domain={[0, yMax]}
                    ticks={ticks}
                    width={Math.max(22, Math.round(24 * u))}
                    allowDecimals={false}
                    axisLine={axisLine}
                    tickLine={tickLine}
                    tick={makeAxisTickPop({
                      fill: AXIS_TICK_FILL,
                      fontSize: 13 * u,
                      textAnchor: 'end',
                      dx: -2,
                      height: Math.round(18 * u),
                    })}
                  />
                  {series.map((s, si) => {
                    const color = lineColor(si, s.color)
                    return (
                      <Line
                        key={si}
                        type="linear"
                        dataKey={`s${si}`}
                        stroke={color}
                        strokeWidth={Math.max(2.2, 3.6 * u)}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        dot={{ r: Math.max(1.6, 2.4 * u), fill: color, stroke: 'none' }}
                        connectNulls={false}
                        hide={seriesHide}
                        {...anim}
                        isAnimationActive={false}
                      />
                    )
                  })}
                </LineChart>
              </ResponsiveContainer>
            </div>

            <ul className="gdp__legend">
              {series.map((s, i) => (
                <li key={i}>
                  <i style={{ background: lineColor(i, s.color) }} />
                  <TextSwap text={s.name} />
                </li>
              ))}
            </ul>
          </div>
          <footer className="gdp__source"><TextSwap text={source} /></footer>
        </div>

        <aside className="gdp__note">
          {note.map((p, i) => (
            <p key={i}>
              <TextSwap text={p} />
            </p>
          ))}
        </aside>
      </div>
    </BlockShell>
  )
}
