import { NumberPopIn } from '../../motion/NumberPopIn'
import './MetricTile.css'
import { TextSwap } from '../../motion/TextSwap'

export type MetricTileProps = {
  value: string
  label: string
  year?: string
  rank?: string
  benchmark?: string
  benchmarkLabel?: string
}

export function MetricTile({
  value,
  label,
  year,
  rank,
  benchmark,
  benchmarkLabel,
}: MetricTileProps) {
  return (
    <div className="metric-tile">
      <NumberPopIn className="metric-tile__value" value={value} />
      <div className="metric-tile__label"><TextSwap text={label} /></div>
      <div className="metric-tile__meta">
        {rank ? <span className="metric-tile__rank">{rank}</span> : null}
        {year ? <span className="metric-tile__year">{year}</span> : null}
      </div>
      {benchmark ? (
        <div className="metric-tile__bench">
          <NumberPopIn className="metric-tile__bench-val" value={benchmark} delayMs={40} />
          {benchmarkLabel ? (
            <span className="metric-tile__bench-lbl"><TextSwap text={benchmarkLabel} /></span>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
