import { NumberPopIn } from '../motion/NumberPopIn'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './EduBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type EduRow = {
  label: string
  value: string
  year?: string
  benchmark?: string
  benchmarkLabel?: string
}

export type EduBlockProps = {
  status?: BlockStatus
  title?: string
  /** Заголовок левой колонки */
  enrollmentTitle?: string
  enrollment: EduRow[]
  /** Нет на слайде Эритреи — колонку не рисуем. */
  govSpend?: EduRow & { label: string }
  source: string
  width?: number | string
  height?: number | string
}

export function EduBlock({
  status = 'draft',
  title = 'Образование',
  enrollmentTitle = 'Валовой коэффициент охвата:',
  enrollment,
  govSpend,
  source,
  width = 536,
  height,
}: EduBlockProps) {
  return (
    <BlockShell id="edu" status={status} width={width} height={height} className="edu-block">
      <div className={govSpend ? 'edu' : 'edu edu--no-gov'}>
        <h3 className="edu__title"><TextSwap text={title} /></h3>
        <div className="edu__card">
          <div className="edu__cols">
            <div className="edu__left">
              <div className="edu__head"><TextSwap text={enrollmentTitle} /></div>
              <div className="edu__rows">
                {enrollment.map((r, i) => (
                  <div key={i} className="edu__row">
                    <div className="edu__lbl"><TextSwap text={r.label} /></div>
                    <div className="edu__nums">
                      <NumberPopIn className="edu__val" value={r.value} delayMs={i * 80} />
                      {r.year ? <span className="edu__year">{r.year}</span> : <span />}
                      {r.benchmark ? (
                        <span className="edu__bench">
                          <NumberPopIn className="edu__bench-val" value={r.benchmark} delayMs={i * 80 + 40} />
                          {r.benchmarkLabel ? (
                            <span className="edu__bench-lbl"><TextSwap text={r.benchmarkLabel} /></span>
                          ) : null}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            {govSpend ? (
              <div className="edu__right">
                <div className="edu__head"><TextSwap text={govSpend.label} /></div>
                <div className="edu__spend">
                  <NumberPopIn className="edu__val" value={govSpend.value} delayMs={120} />
                  {govSpend.year ? <div className="edu__year">{govSpend.year}</div> : null}
                  {govSpend.benchmark ? (
                    <div className="edu__bench-val">{govSpend.benchmark}</div>
                  ) : null}
                  {govSpend.benchmarkLabel ? (
                    <div className="edu__bench-lbl"><TextSwap text={govSpend.benchmarkLabel} /></div>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
          {source ? <footer className="edu__source"><TextSwap text={source} /></footer> : null}
        </div>
      </div>
    </BlockShell>
  )
}
