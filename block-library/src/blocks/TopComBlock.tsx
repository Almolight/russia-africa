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
  /** знаков после запятой у подписи бара, как numFmt 0.0% / 0.000% */
  labelDecimals?: number
  width?: number | string
  height?: number | string
}

function fmtBarPct(value: number, decimals = 1) {
  return `${(value * 100).toFixed(decimals)}%`
}

function fmtAxisPct(value: number, decimals = 1) {
  const pct = value * 100
  if (decimals > 1) return `${pct.toFixed(decimals)}%`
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
  labelDecimals = 1,
  width = 606,
  height,
}: TopComBlockProps) {
  const [place1, place2] = placeLabel.split('\n')
  const ticks =
    xTicks && xTicks.length > 0 ? xTicks : [0, xMax]
  const { ref: chartRef, chartClass } = useChartEnter(items.map((i) => i.value).join('|'))
  const dense = items.length >= 8

  return (
    <BlockShell id="top_com" status={status} width={width} height={height} className="topcom-block">
      <div className={dense ? 'topcom topcom--dense' : 'topcom'}>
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
                  <div className="topcom__name"><TextSwap text={it.name} /></div>
                  <div className="topcom__track">
                    <div
                      className="topcom__bar"
                      style={{ width: `${pct}%`, background: barColor }}
                      title={`${it.name}: ${fmtBarPct(it.value, labelDecimals)}`}
                    />
                    {it.showLabel ? (
                      <NumberPopIn
                        kind="chart"
                        className="topcom__val"
                        value={fmtBarPct(it.value, labelDecimals)}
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
            <div className="topcom__axis-track">
            {ticks.map((t, i) => (
              <span key={t} style={{ left: `${xMax > 0 ? (t / xMax) * 100 : 0}%` }}>
                <i />
                <NumberPopIn
                  kind="chart"
                  value={fmtAxisPct(t, labelDecimals)}
                  delayMs={i * 28}
                />
              </span>
            ))}
            </div>
          </div>
        </div>

        {source ? <footer className="topcom__source"><TextSwap text={source} /></footer> : null}
      </div>
    </BlockShell>
  )
}
