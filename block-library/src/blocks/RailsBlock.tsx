import { useLayoutEffect, useRef } from 'react'
import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './RailsBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type RailSlice = {
  name: string
  /** доля 0–1, слева → направо */
  value: number
  color: string
  /** подпись только если в series есть showVal */
  showLabel?: boolean
  labelColor?: string
}

export type RailsBlockProps = {
  status?: BlockStatus
  title?: string
  length: string
  lengthLabel: string
  rank?: string
  rankLabel?: string
  statusTitle: string
  slices: RailSlice[]
  source?: string
  width?: number | string
}

export function RailsBlock({
  status = 'draft',
  title = 'Железные дороги',
  length,
  lengthLabel,
  rank,
  rankLabel,
  statusTitle,
  slices,
  source,
  width = 614,
}: RailsBlockProps) {
  const { ref: chartRef, chartClass } = useChartEnter(slices.map((s) => s.value).join('|'))
  const legendRef = useRef<HTMLUListElement>(null)
  useLayoutEffect(() => {
    const el = legendRef.current
    if (!el) return
    el.style.transform = 'none'
    const avail = 560
    if (el.scrollWidth > avail) {
      const s = avail / el.scrollWidth
      el.style.transform = `scale(${s})`
      el.style.transformOrigin = 'left center'
    }
  }, [slices])

  return (
    <BlockShell id="rails" status={status} width={width} className="rails-block">
      <div className={`rails ${chartClass}`} ref={chartRef}>
        <h3 className="rails__title"><TextSwap text={title} /></h3>

        <div className="rails__km">
          <span className="rails__val">{length}</span>
          <span className="rails__cap"><TextSwap text={lengthLabel} /></span>
        </div>
        {rank ? (
          <div className="rails__rank">
            <span className="rails__val">{rank}</span>
            {rankLabel ? (
              <span className="rails__cap"><TextSwap text={rankLabel} /></span>
            ) : null}
          </div>
        ) : null}

        <h4 className="rails__status"><TextSwap text={statusTitle} /></h4>

        <ul className="rails__legend" ref={legendRef}>
          {slices.map((s, i) => (
            <li key={i}>
              <i style={{ background: s.color }} />
              <TextSwap text={s.name} />
            </li>
          ))}
        </ul>

        <div className="rails__bar" role="img" aria-label={statusTitle}>
          {slices.map((s, i) => {
            const pct = Math.round(s.value * 100)
            return (
              <div
                key={i}
                className="rails__seg"
                style={{ width: `${s.value * 100}%`, background: s.color }}
                title={`${s.name}: ${pct}%`}
              >
                {s.showLabel ? (
                  <span style={{ color: s.labelColor ?? '#000' }}>
                    <NumberPopIn kind="chart" value={`${pct}%`} />
                  </span>
                ) : null}
              </div>
            )
          })}
        </div>

        {source ? <footer className="rails__source"><TextSwap text={source} /></footer> : null}
      </div>
    </BlockShell>
  )
}
