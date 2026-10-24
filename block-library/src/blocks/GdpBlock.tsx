import { Line, LineChart, XAxis, YAxis } from 'recharts'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './GdpBlock.css'
import { TextSwap } from '../motion/TextSwap'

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
  const { ref: chartRef, chartOn, charts, anim } = useChartEnter(years.join('|'))

  return (
    <BlockShell id="gdp" status={status} width={width} className="gdp-block">
      <div className="gdp">
        <h3 className="gdp__title"><TextSwap text={title} /></h3>
        {band ? (
          <div
            className="gdp__band"
            style={{
              left: band.x,
              top: band.y,
              width: band.w,
              height: band.h,
              background: band.color ?? '#F4F4F4',
            }}
          />
        ) : null}

        <div className="gdp__chart" ref={chartRef}>
          <LineChart
            width={CHART_W}
            height={CHART_H}
            data={rows}
            margin={{ top: 16, right: 142, bottom: 8, left: 0 }}
          >
            <XAxis
              dataKey="year"
              interval={0}
              tickLine={false}
              axisLine={{ stroke: '#000', strokeWidth: 1.3 }}
              tick={{ fill: '#000', fontSize: 13, fontFamily: 'Arial, Helvetica, sans-serif' }}
              angle={-60}
              textAnchor="end"
              height={36}
              tickMargin={2}
            />
            <YAxis
              domain={[0, yMax]}
              ticks={ticks}
              width={22}
              allowDecimals={false}
              axisLine={{ stroke: '#000', strokeWidth: 1.3 }}
              tickLine={{ stroke: '#000', strokeWidth: 1 }}
              tick={{ fill: '#000', fontSize: 13, fontFamily: 'Arial, Helvetica, sans-serif' }}
            />
            {chartOn || !charts
              ? series.map((s, si) => (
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
                    {...anim}
                  />
                ))
              : null}
          </LineChart>
        </div>

        <ul className="gdp__legend">
          {series.map((s, i) => (
            <li key={i}>
              <i style={{ background: s.color }} />
              <span>{s.name}</span>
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
