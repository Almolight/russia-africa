import { Cell, Pie, PieChart } from 'recharts'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './InvestorsBlock.css'
import { TextSwap } from '../motion/TextSwap'
import { useBlockScale } from '../panel/blockScale'

export type InvestorSlice = {
  name: string
  /** доля 0–1, подпись — round до целых % (формат 0%) */
  value: number
  color: string
}

export type InvestorsBlockProps = {
  status?: BlockStatus
  title: string
  subtitle: string
  /** по часовой от 12 часов, как firstSliceAng = 0 */
  slices: InvestorSlice[]
  source: string
  width?: number | string
  height?: number | string
}

type SliceLabelProps = {
  cx?: number
  cy?: number
  midAngle?: number
  outerRadius?: number
  value?: number
}

function SliceLabel({
  cx = 0,
  cy = 0,
  midAngle = 0,
  outerRadius = 0,
  value = 0,
}: SliceLabelProps) {
  const u = useBlockScale()
  const rad = (-midAngle * Math.PI) / 180
  const r = outerRadius + 16 * u
  const x = cx + r * Math.cos(rad)
  const y = cy + r * Math.sin(rad)
  const cos = Math.cos(rad)
  const anchor = cos > 0.4 ? 'start' : cos < -0.4 ? 'end' : 'middle'
  const n = Math.round(value * 100)
  return (
    <ChartNumberSvg
      x={x}
      y={y}
      value={`${n}%`}
      className="inv__pct"
      textAnchor={anchor}
      width={52 * u}
      height={22 * u}
    />
  )
}

export function InvestorsBlock({
  status = 'draft',
  title,
  subtitle,
  slices,
  source,
  width = 560,
  height,
}: InvestorsBlockProps) {
  const u = useBlockScale()
  const { ref: chartRef, chartOn, charts, anim } = useChartEnter(
    slices.map((s) => s.value).join('|'),
  )

  return (
    <BlockShell id="investors" status={status} width={width} height={height ?? 350} className="investors-block">
      <div className="inv">
        <h3 className="inv__title"><TextSwap text={title} /></h3>
        <p className="inv__sub"><TextSwap text={subtitle} /></p>

        <div className="inv__stage">
          <div className="inv__chart" ref={chartRef}>
          {chartOn || !charts ? (
            <PieChart width={Math.round(504 * u)} height={Math.round(248 * u)}>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                cx={162 * u}
                cy={124 * u}
                innerRadius={53 * u}
                outerRadius={88 * u}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                {...anim}
                labelLine={false}
                label={SliceLabel}
              >
                {slices.map((s) => (
                  <Cell key={s.color + String(s.value)} fill={s.color} stroke="none" />
                ))}
              </Pie>
            </PieChart>
          ) : null}
        </div>

        <ul className="inv__legend">
          {slices.map((s, i) => (
            <li key={i}>
              <i style={{ background: s.color }} />
              {s.name}
            </li>
          ))}
        </ul>

        </div>
        <footer className="inv__source"><TextSwap text={source} /></footer>
      </div>
    </BlockShell>
  )
}
