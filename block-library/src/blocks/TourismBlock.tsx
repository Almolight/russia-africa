import { Cell, Pie, PieChart } from 'recharts'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './TourismBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type TourismSlice = {
  name: string
  /** доля 0–1, подпись — round, формат 0% */
  value: number
  color: string
  /** false = c:delete на dLbl (Коморы: 2% скрыты) */
  showLabel?: boolean
}

export type TourismKpi = {
  label: string
  value: string
  year: string
  benchmark: string
  benchmarkLabel: string
}

export type TourismBlockProps = {
  status?: BlockStatus
  title?: string
  headline: string
  subtitle: string
  /** по часовой от 12 часов, firstSliceAng = 0 */
  slices: TourismSlice[]
  totalLabel: string
  totalValue: string
  totalUnit: string
  note: string
  kpis: TourismKpi[]
  source: string
  width?: number | string
}

type SliceLabelProps = {
  cx?: number
  cy?: number
  midAngle?: number
  outerRadius?: number
  value?: number
  showLabel?: boolean
}

const CX = 148
const CY = 132
const OUTER = 84

function SliceLabel({
  cx = 0,
  cy = 0,
  midAngle = 0,
  outerRadius = 0,
  value = 0,
  showLabel = true,
}: SliceLabelProps) {
  if (!showLabel) return null
  const rad = (-midAngle * Math.PI) / 180
  const r = outerRadius + 18
  const x = cx + r * Math.cos(rad)
  const y = cy + r * Math.sin(rad)
  const cos = Math.cos(rad)
  const anchor = cos > 0.35 ? 'start' : cos < -0.35 ? 'end' : 'middle'
  return (
    <ChartNumberSvg
      x={x}
      y={y}
      value={`${Math.round(value * 100)}%`}
      className="tourism__pct"
      textAnchor={anchor}
      width={52}
      height={22}
    />
  )
}

export function TourismBlock({
  status = 'draft',
  title = 'Туризм',
  headline,
  subtitle,
  slices,
  totalLabel,
  totalValue,
  totalUnit,
  note,
  kpis,
  source,
  width = 1260,
}: TourismBlockProps) {
  const { ref: chartRef, chartOn, charts, anim } = useChartEnter(
    slices.map((s) => s.value).join('|'),
  )

  return (
    <BlockShell id="tourism" status={status} width={width} className="tourism-block">
      <div className="tourism">
        <h3 className="tourism__title"><TextSwap text={title} /></h3>
        <div className="tourism__rule" />

        <h4 className="tourism__headline"><TextSwap text={headline} /></h4>
        <p className="tourism__sub"><TextSwap text={subtitle} /></p>

        <div className="tourism__chart" ref={chartRef}>
          {chartOn || !charts ? (
            <PieChart width={300} height={270} style={{ overflow: 'visible' }}>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                cx={CX}
                cy={CY}
                innerRadius={50}
                outerRadius={OUTER}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                {...anim}
                labelLine={false}
                label={(props: SliceLabelProps & { index?: number }) => (
                  <SliceLabel
                    {...props}
                    showLabel={slices[props.index ?? -1]?.showLabel !== false}
                  />
                )}
              >
                {slices.map((s) => (
                  <Cell key={s.color + String(s.value)} fill={s.color} stroke="none" />
                ))}
              </Pie>
            </PieChart>
          ) : null}
        </div>

        <div className="tourism__total">
          <span className="tourism__total-k">{totalLabel}</span>
          <NumberPopIn kind="chart" className="tourism__total-n" value={totalValue} />
          <span className="tourism__total-u">{totalUnit}</span>
        </div>

        <ul className="tourism__legend">
          {slices.map((s, i) => (
            <li key={i}>
              <i style={{ background: s.color }} />
              {s.name}
            </li>
          ))}
        </ul>

        <p className="tourism__note"><TextSwap text={note} /></p>
        <footer className="tourism__source tourism__source--left"><TextSwap text={source} /></footer>

        <div className="tourism__panel">
          {kpis.map((k, i) => (
            <div className="tourism__kpi" data-i={i} key={i}>
              <div className="tourism__kpi-label"><TextSwap text={k.label} /></div>
              <NumberPopIn className="tourism__kpi-val" value={k.value} delayMs={i * 90} />
              <div className="tourism__kpi-year">{k.year}</div>
              <div className="tourism__kpi-bench">{k.benchmark}</div>
              <div className="tourism__kpi-bench-lbl"><TextSwap text={k.benchmarkLabel} /></div>
            </div>
          ))}
          <div className="tourism__dash" />
          <footer className="tourism__source tourism__source--right"><TextSwap text={source} /></footer>
        </div>
      </div>
    </BlockShell>
  )
}
