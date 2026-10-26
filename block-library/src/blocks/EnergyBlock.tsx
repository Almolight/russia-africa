import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './EnergyBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type EnergySlice = { name: string; value: number; color: string }

export type EnergyMetric = {
  label: string
  value: string
  year?: string
  rank?: string
  note?: string
}

export type EnergyBlockProps = {
  status?: BlockStatus
  title?: string
  generationTitle: string
  /** слева → направо в стеке */
  generation: EnergySlice[]
  metrics: EnergyMetric[]
  sourceLeft?: string
  sourceRight?: string
  source?: string
  width?: number | string
}

const AXIS = [0, 20, 40, 60, 80, 100]

function darkLabel(hex: string) {
  const n = Number.parseInt(hex.replace('#', ''), 16)
  if (Number.isNaN(n)) return false
  const r = (n >> 16) & 255
  const g = (n >> 8) & 255
  const b = n & 255
  return (r * 299 + g * 587 + b * 114) / 1000 < 150
}

export function EnergyBlock({
  status = 'draft',
  title = 'Электроэнергия',
  generationTitle,
  generation,
  metrics,
  sourceLeft = 'Источник: Всемирный банк, ВОЗ',
  sourceRight = 'Источник: Ember, 2024 г.',
  source,
  width = 1175,
}: EnergyBlockProps) {
  const leftSrc = sourceLeft || source || ''
  const rightSrc = sourceRight || ''
  const { ref: chartRef, chartClass } = useChartEnter(generation.map((g) => g.value).join('|'))

  return (
    <BlockShell id="energy" status={status} width={width} className="energy-block">
      <div className="energy">
        <div className="energy__bg" />
        <h3 className="energy__title"><TextSwap text={title} /></h3>

        <ul className="energy__metrics">
          {metrics.map((m, i) => (
            <li key={i} className={`energy__metric energy__metric--${i}`}>
              <div className="energy__metric-label"><TextSwap text={m.label} /></div>
              <div className="energy__metric-val">
                <NumberPopIn className="energy__pct" value={m.value} delayMs={i * 90} />
                {m.year ? <span className="energy__year">{m.year}</span> : null}
              </div>
              <div className="energy__metric-side">
                {m.rank ? <span className="energy__rank">{m.rank}</span> : null}
                {m.note ? <span className="energy__note"><TextSwap text={m.note} /></span> : null}
              </div>
            </li>
          ))}
        </ul>

        <div className="energy__gen">
          <h4 className="energy__gen-title"><TextSwap text={generationTitle} /></h4>
          <ul className="energy__legend">
            {generation.map((g, i) => (
              <li key={i}>
                <i style={{ background: g.color }} />
                <TextSwap text={g.name} />
              </li>
            ))}
          </ul>

          <div className={`energy__plot ${chartClass}`} ref={chartRef}>
            <div className="energy__bar" role="img" aria-label={generationTitle}>
              {generation.map((g, gi) => {
                const pct = Math.round(g.value * 100)
                const show = pct >= 5
                return (
                  <div
                    key={gi}
                    className="energy__seg"
                    style={{ width: `${g.value * 100}%`, background: g.color }}
                    title={`${g.name}: ${pct}%`}
                  >
                    {show ? (
                      <NumberPopIn
                        kind="chart"
                        className={
                          darkLabel(g.color)
                            ? 'energy__seg-lbl energy__seg-lbl--light'
                            : 'energy__seg-lbl'
                        }
                        value={`${pct}%`}
                      />
                    ) : null}
                  </div>
                )
              })}
            </div>
          </div>
          <div className="energy__axis">
            {AXIS.map((t, i) => (
              <span key={t} style={{ left: `${t}%` }}>
                <i />
                <NumberPopIn kind="chart" value={`${t}%`} delayMs={i * 28} />
              </span>
            ))}
          </div>
        </div>

        {leftSrc ? <footer className="energy__source energy__source--left"><TextSwap text={leftSrc} /></footer> : null}
        {rightSrc ? <footer className="energy__source energy__source--right"><TextSwap text={rightSrc} /></footer> : null}
      </div>
    </BlockShell>
  )
}
