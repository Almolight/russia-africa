import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './TopComBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type TopComItem = {
  name: string
  /** доля, 0–1 */
  value: number
  rank: string
  /** подпись у конца бара (в макете — по dLbl / delete) */
  showLabel?: boolean
}

export type TopComBlockProps = {
  status?: BlockStatus
  title?: string
  info?: string
  placeLabel?: string
  items: TopComItem[]
  source?: string
  /** правая граница оси, доля 0–1 */
  xMax?: number
  /** тики оси из PPTX (доля 0–1) */
  xTicks?: number[]
  barColor?: string
  width?: number | string
}

function fmtBarPct(value: number) {
  return `${(value * 100).toFixed(1)}%`
}

function fmtAxisPct(value: number) {
  const pct = value * 100
  if (Math.abs(pct - Math.round(pct)) < 1e-6) return `${Math.round(pct)}%`
  return `${pct.toFixed(1)}%`
}

export function TopComBlock({
  status = 'draft',
  title = 'Добывающий сектор',
  info = 'Доля мировой добычи, 2024 г.',
  placeLabel = 'место\nв мире',
  items,
  source = 'Источник: World Mining',
  xMax = 0.001,
  xTicks,
  barColor = '#4190CB',
  width = 606,
}: TopComBlockProps) {
  const [place1, place2] = placeLabel.split('\n')
  const ticks =
    xTicks && xTicks.length > 0 ? xTicks : [0, xMax]
  const { ref: chartRef, chartClass } = useChartEnter(items.map((i) => i.value).join('|'))

  return (
    <BlockShell id="top_com" status={status} width={width} className="topcom-block">
      <div className="topcom">
        <h3 className="topcom__title"><TextSwap text={title} /></h3>
        {info ? <p className="topcom__info"><TextSwap text={info} /></p> : null}
        <div className="topcom__place">
          <div>{place1}</div>
          {place2 ? <div>{place2}</div> : null}
        </div>

        <div className={`topcom__chart ${chartClass}`} ref={chartRef}>
          <div className="topcom__rows">
            {items.map((it, i) => {
              const pct = xMax > 0 ? (it.value / xMax) * 100 : 0
              return (
                <div className="topcom__row" key={i} style={{ ['--chart-i' as string]: i }}>
                  <div className="topcom__name">{it.name}</div>
                  <div className="topcom__track">
                    <div
                      className="topcom__bar"
                      style={{ width: `${pct}%`, background: barColor }}
                      title={`${it.name}: ${fmtBarPct(it.value)}`}
                    />
                    {it.showLabel ? (
                      <NumberPopIn
                        kind="chart"
                        className="topcom__val"
                        value={fmtBarPct(it.value)}
                        delayMs={i * 40}
                      />
                    ) : null}
                  </div>
                  <div className="topcom__rank">{it.rank}</div>
                </div>
              )
            })}
          </div>
          <div className="topcom__axis">
            {ticks.map((t) => (
              <span key={t} style={{ left: `${xMax > 0 ? (t / xMax) * 100 : 0}%` }}>
                <i />
                {fmtAxisPct(t)}
              </span>
            ))}
          </div>
        </div>

        {source ? <footer className="topcom__source"><TextSwap text={source} /></footer> : null}
      </div>
    </BlockShell>
  )
}
