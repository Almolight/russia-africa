import { Cell, Pie, PieChart } from 'recharts'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './InvestorsBlock.css'
import { TextSwap } from '../motion/TextSwap'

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
  const rad = (-midAngle * Math.PI) / 180
  const r = outerRadius + 16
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
      width={52}
      height={22}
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
}: InvestorsBlockProps) {
  const { ref: chartRef, chartOn, charts, anim } = useChartEnter(
    slices.map((s) => s.value).join('|'),
  )

  return (
    <BlockShell id="investors" status={status} width={width} className="investors-block">
      <div className="inv">
        <h3 className="inv__title"><TextSwap text={title} /></h3>
        <p className="inv__sub"><TextSwap text={subtitle} /></p>

        <div className="inv__chart" ref={chartRef}>
          {chartOn || !charts ? (
            <PieChart width={504} height={248}>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                cx={162}
                cy={114}
                innerRadius={53}
                outerRadius={88}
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

        <footer className="inv__source"><TextSwap text={source} /></footer>
      </div>
    </BlockShell>
  )
}
