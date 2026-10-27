import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { formatSourceLine } from '../panel/localize'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './EnergyBlock.css'
import { TextSwap } from '../motion/TextSwap'

/** Неразрывный «э/э», чтобы слэш не стал точкой переноса. */
function keepEeTogether(text: string) {
  return text.replace(/э\/э/gi, 'э/\u2060э')
}

/** «Компании с перебоями в э/э, %» → голова одной строкой, «%…» на второй. */
function splitEnergyPct(label: string): [string, string | null] {
  const flat = label.replace(/\s+/g, ' ').trim()
  const m = flat.match(/^(.*?),\s*(%.*)$/)
  if (!m) return [keepEeTogether(flat), null]
  return [keepEeTogether(`${m[1]},`), m[2]]
}

/** Сноска топлива: половина пунктов на вторую строку, чтобы влезла справа от ранга. */
function wrapEnergyNote(note: string): string {
  const parts = note.split(', ')
  if (parts.length < 4) return note
  const mid = Math.ceil(parts.length / 2)
  return `${parts.slice(0, mid).join(', ')},\n${parts.slice(mid).join(', ')}`
}

export type EnergySlice = { name: string; value: number; color: string; showLabel?: boolean }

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
  const leftSrc = formatSourceLine(sourceLeft || source || '')
  const rightSrc = formatSourceLine(sourceRight || '')
  const { ref: chartRef, chartClass } = useChartEnter(generation.map((g) => g.value).join('|'))

  return (
    <BlockShell id="energy" status={status} width={width} className="energy-block">
      <div className="energy">
        <div className="energy__bg" />
        <h3 className="energy__title"><TextSwap text={title} /></h3>

        <ul className="energy__metrics">
          {metrics.map((m, i) => {
            const [head, unit] = splitEnergyPct(m.label)
            return (
            <li key={i} className={`energy__metric energy__metric--${i}`}>
              <div className="energy__metric-label">
                <TextSwap className="energy__metric-head" text={head} />
                {unit ? <TextSwap className="energy__metric-unit" text={unit} /> : null}
              </div>
              <div className="energy__metric-val">
                <NumberPopIn className="energy__pct" value={m.value} delayMs={i * 90} />
                {m.year ? <span className="energy__year">{m.year}</span> : null}
              </div>
              <div className="energy__metric-side">
                {m.rank ? <span className="energy__rank">{m.rank}</span> : null}
              </div>
              {m.note ? (
                <span className="energy__note"><TextSwap text={wrapEnergyNote(m.note)} /></span>
              ) : (
                <span className="energy__note energy__note--empty" />
              )}
            </li>
            )
          })}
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
                const show = g.showLabel || pct >= 5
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
