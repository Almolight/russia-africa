import { Cell, Pie, PieChart } from 'recharts'
import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './TourismBlock.css'
import { TextSwap } from '../motion/TextSwap'
import { useBlockScale } from '../panel/blockScale'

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

const CX = 150
const CY = 140
const INNER = 56
const OUTER = 94
const LABEL_GAP = 11

function SliceLabel({
  cx = 0,
  cy = 0,
  midAngle = 0,
  outerRadius = 0,
  value = 0,
  showLabel = true,
}: SliceLabelProps) {
  const u = useBlockScale()
  if (!showLabel) return null
  const rad = (-midAngle * Math.PI) / 180
  const r = outerRadius + LABEL_GAP * u + 3
  const x = cx + r * Math.cos(rad)
  const y = cy + r * Math.sin(rad)
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      className="tourism__pct"
      fontSize={13 * u}
      fontFamily="Arial, Helvetica, sans-serif"
      fill="#000"
    >
      {`${Math.round(value * 100)}%`}
    </text>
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
  const u = useBlockScale()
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
            <PieChart
              width={Math.round(318 * u)}
              height={Math.round(288 * u)}
              margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
              style={{ overflow: 'visible' }}
            >
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                cx={CX * u}
                cy={CY * u}
                innerRadius={INNER * u}
                outerRadius={OUTER * u}
                startAngle={90}
                endAngle={-270}
                stroke="#fff"
                strokeWidth={1.5}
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
                  <Cell key={s.color + String(s.value)} fill={s.color} stroke="#fff" strokeWidth={1.5} />
                ))}
              </Pie>
            </PieChart>
          ) : null}
        </div>

        <div className="tourism__total">
          <span className="tourism__total-k"><TextSwap text={totalLabel} /></span>
          <NumberPopIn kind="chart" className="tourism__total-n" value={totalValue} />
          <span className="tourism__total-u"><TextSwap text={totalUnit} /></span>
        </div>

        <ul className="tourism__legend">
          {slices.filter((_, i) => i % 2 === 0).map((s, i) => (
            <li key={`a${i}`}>
              <i style={{ background: s.color }} />
              <TextSwap text={s.name} />
            </li>
          ))}
          {slices.filter((_, i) => i % 2 === 1).map((s, i) => (
            <li key={`b${i}`}>
              <i style={{ background: s.color }} />
              <TextSwap text={s.name} />
            </li>
          ))}
        </ul>

        <p className="tourism__note"><TextSwap text={note} /></p>
        <footer className="tourism__source tourism__source--left"><TextSwap text={source} /></footer>

        <div className="tourism__panel">
          {kpis.map((k, i) => (
            <div className="tourism__kpi" data-i={i} key={i}>
              {k.label?.trim() ? (
                <div className="tourism__kpi-label"><TextSwap text={k.label} /></div>
              ) : null}
              <div className="tourism__kpi-nums">
                <div className="tourism__kpi-pair">
                  <NumberPopIn className="tourism__kpi-val" value={k.value} delayMs={i * 90} />
                  <div className="tourism__kpi-year">{k.year}</div>
                </div>
                <div className="tourism__kpi-pair">
                  <div className="tourism__kpi-bench">{k.benchmark}</div>
                  <div className="tourism__kpi-bench-lbl"><TextSwap text={k.benchmarkLabel} /></div>
                </div>
              </div>
              {i === 0 ? <div className="tourism__dash" /> : null}
            </div>
          ))}
          <footer className="tourism__source tourism__source--right"><TextSwap text={source} /></footer>
        </div>
      </div>
    </BlockShell>
  )
}
