import { Line, LineChart, XAxis, YAxis } from 'recharts'
import { makeAxisTickPop } from '../motion/AxisTickPop'
import { useChartEnter } from '../motion/useChartEnter'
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
}

const CHART_W = 341
const CHART_H = 270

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
  const { ref: chartRef, seriesHide, anim } = useChartEnter(years.join('|'))

  return (
    <BlockShell id="gdp" status={status} width={width} className="gdp-block">
      <div className="gdp">
        <h3 className="gdp__title"><TextSwap text={title} /></h3>
        {band ? (
          <div
            className="gdp__band"
            style={{
              left: band.x * u,
              top: band.y * u,
              width: band.w * u,
              height: band.h * u,
              background: band.color ?? '#F4F4F4',
            }}
          />
        ) : null}

        <div className="gdp__chart" ref={chartRef}>
          <LineChart
            width={Math.round(CHART_W * u)}
            height={Math.round(CHART_H * u)}
            data={rows}
            margin={{ top: 16 * u, right: 142 * u, bottom: 4 * u, left: 0 }}
          >
            <XAxis
              dataKey="year"
              interval={0}
              tickLine={false}
              axisLine={{ stroke: '#000', strokeWidth: 1.3 }}
              tick={makeAxisTickPop({
                fill: '#000',
                fontSize: 10 * u,
                textAnchor: 'end',
                angle: -90,
                dy: 4,
                height: Math.round(14 * u),
              })}
              height={Math.round(36 * u)}
              tickMargin={2}
            />
            <YAxis
              domain={[0, yMax]}
              ticks={ticks}
              width={Math.round(22 * u)}
              allowDecimals={false}
              axisLine={{ stroke: '#000', strokeWidth: 1.3 }}
              tickLine={{ stroke: '#000', strokeWidth: 1 }}
              tick={makeAxisTickPop({
                fill: '#000',
                fontSize: 13 * u,
                textAnchor: 'end',
                dx: -2,
                height: Math.round(18 * u),
              })}
            />
            {series.map((s, si) => (
              <Line
                key={si}
                type="linear"
                dataKey={`s${si}`}
                stroke={s.color}
                strokeWidth={3.6}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={{ r: 2.4, fill: s.color, stroke: 'none' }}
                connectNulls={false}
                hide={seriesHide}
                {...anim}
              />
            ))}
          </LineChart>
        </div>

        <ul className="gdp__legend">
          {series.map((s, i) => (
            <li key={i}>
              <i style={{ background: s.color }} />
              <TextSwap text={s.name} />
            </li>
          ))}
        </ul>

        <div className="gdp__note">
          {note.map((p, i) => (
            <p key={i}>
              <TextSwap text={p} />
            </p>
          ))}
        </div>
        <footer className="gdp__source"><TextSwap text={source} /></footer>
      </div>
    </BlockShell>
  )
}
