import { NumberPopIn } from '../motion/NumberPopIn'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './HealthBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type HealthMetric = {
  label: string
  value: string
  year?: string
  /** ранг N/54, accent5 */
  rank?: string
  /** бенчмарк вместо ранга (младенческая смертность) */
  benchmark?: string
  benchmarkLabel?: string
}

export type HealthBlockProps = {
  status?: BlockStatus
  title?: string
  metrics: HealthMetric[]
  source: string
  width?: number | string
  height?: number | string
}

/** «Младенческая смертность» / единица — две строки, без скобок. */
function wrapInfantLabel(label: string) {
  const one = label.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim()
  if (/^Младенческая смертность/i.test(one) && /рождений/i.test(one)) {
    return 'Младенческая смертность\nНа 1000 рождений.'
  }
  if (/^Infant mortality/i.test(one) && /live births/i.test(one)) {
    return 'Infant mortality\nper 1,000 live births'
  }
  if (/^Mortalité infantile/i.test(one) && /naissances/i.test(one)) {
    return 'Mortalité infantile\npour 1 000 naissances vivantes'
  }
  return label
}

function isTfr(label: string) {
  const t = label.toLowerCase()
  return (
    t.includes('скр') ||
    t.includes('tfr') ||
    t.includes('isf') ||
    t.includes('детей на женщину') ||
    t.includes('children per woman')
  )
}

/** PPT: 2×3. Без СКР дыра справа сверху (Маврикий), не сдвиг второй метрики вправо. */
function healthCells(metrics: HealthMetric[]): (HealthMetric | null)[] {
  if (metrics.length === 5 && !metrics.some((m) => isTfr(m.label))) {
    return [metrics[0]!, null, ...metrics.slice(1)]
  }
  return metrics
}

export function HealthBlock({
  status = 'draft',
  title = 'Здравоохранение',
  metrics,
  source,
  width = 606,
  height,
}: HealthBlockProps) {
  const cells = healthCells(metrics)
  return (
    <BlockShell id="health" status={status} width={width} height={height} className="health-block">
      <div className={metrics.length > 4 ? 'health health--tall' : 'health'}>
        <h3 className="health__title"><TextSwap text={title} /></h3>
        <div className="health__card">
          <div className="health__grid">
            {cells.map((m, i) =>
              m ? (
                <div key={i} className="health__cell">
                  <div className="health__lbl"><TextSwap text={wrapInfantLabel(m.label)} /></div>
                  <div className="health__nums">
                    <span className="health__lead">
                      <NumberPopIn className="health__val" value={m.value} delayMs={i * 80} />
                      {m.year ? <span className="health__year">{m.year}</span> : null}
                    </span>
                    {m.benchmark ? (
                      <span className="health__bench">
                        <NumberPopIn className="health__bench-val" value={m.benchmark} delayMs={i * 80 + 40} />
                        {m.benchmarkLabel ? (
                          <span className="health__bench-lbl"><TextSwap text={m.benchmarkLabel} /></span>
                        ) : null}
                      </span>
                    ) : m.rank ? (
                      <span className="health__rank">{m.rank}</span>
                    ) : null}
                  </div>
                </div>
              ) : (
                <div key={i} className="health__cell health__cell--empty" aria-hidden="true" />
              ),
            )}
          </div>
          {source ? <footer className="health__source"><TextSwap text={source} /></footer> : null}
        </div>
      </div>
    </BlockShell>
  )
}
