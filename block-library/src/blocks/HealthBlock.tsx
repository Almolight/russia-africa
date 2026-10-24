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
}

export function HealthBlock({
  status = 'draft',
  title = 'Здравоохранение',
  metrics,
  source,
  width = 606,
}: HealthBlockProps) {
  return (
    <BlockShell id="health" status={status} width={width} className="health-block">
      <div className={metrics.length > 4 ? 'health health--tall' : 'health'}>
        <h3 className="health__title"><TextSwap text={title} /></h3>
        <div className="health__card">
          <div className="health__grid">
            {metrics.map((m, i) => (
              <div key={i} className="health__cell">
                <div className="health__lbl"><TextSwap text={m.label} /></div>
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
            ))}
          </div>
          {source ? <footer className="health__source"><TextSwap text={source} /></footer> : null}
        </div>
      </div>
    </BlockShell>
  )
}
