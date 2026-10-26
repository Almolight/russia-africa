import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './RoadsBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type RoadsRow = {
  name: string
  /** доля с твердым покрытием, 0..1. Слева в стеке */
  paved: number
  /** доля без твердого покрытия, 0..1 */
  unpaved: number
  /** false — точка без подписи (dLbl delete) */
  showLabel?: boolean
}

export type RoadsBlockProps = {
  status?: BlockStatus
  title?: string
  /** сверху → вниз */
  rows: RoadsRow[]
  pavedName?: string
  unpavedName?: string
  pavedColor?: string
  unpavedColor?: string
  note: string
  width?: number | string
}

function pct(value: number) {
  return `${Math.round(value * 100)}%`
}

export function RoadsBlock({
  status = 'draft',
  title = 'Автодороги',
  rows,
  pavedName = 'с твердым\nпокрытием',
  unpavedName = 'без твердого\nпокрытия',
  pavedColor = '#112C3F',
  unpavedColor = '#4190CB',
  note,
  width = 492,
}: RoadsBlockProps) {
  const { ref: chartRef, chartClass } = useChartEnter(
    rows.map((r) => `${r.paved}|${r.unpaved}`).join(';'),
  )
  return (
    <BlockShell id="roads" status={status} width={width} className="roads-block">
      <div className="roads">
        <h3 className="roads__title"><TextSwap text={title} /></h3>

        <div className="roads__legend">
          <span className="roads__leg roads__leg--paved">
            <i style={{ background: pavedColor }} />
            <TextSwap text={pavedName} />
          </span>
          <span className="roads__leg roads__leg--open">
            <i style={{ background: unpavedColor }} />
            <TextSwap text={unpavedName} />
          </span>
        </div>

        <div className={`roads__plot ${chartClass}`} ref={chartRef}>
          <div className="roads__rows">
            <i className="roads__axis-y" />
          {rows.map((row, i) => {
            const show = row.showLabel !== false && row.paved >= 0.08
            return (
              <div key={i} className="roads__row" style={{ ['--chart-i' as string]: i }}>
                <div className="roads__name"><TextSwap text={row.name} /></div>
                <div
                  className="roads__bar"
                  role="img"
                  aria-label={`${row.name}: ${pct(row.paved)} с твердым покрытием`}
                >
                  <div
                    className="roads__seg"
                    style={{ width: `${row.paved * 100}%`, background: pavedColor }}
                  >
                    {show ? (
                      <NumberPopIn kind="chart" value={pct(row.paved)} delayMs={i * 40} />
                    ) : null}
                  </div>
                  <div
                    className="roads__seg"
                    style={{ width: `${row.unpaved * 100}%`, background: unpavedColor }}
                  />
                </div>
              </div>
            )
          })}
          </div>
          <div className="roads__axis">
            <span><NumberPopIn kind="chart" value="0%" /></span>
            <span><NumberPopIn kind="chart" value="100%" delayMs={40} /></span>
          </div>
        </div>

        {note ? <footer className="roads__note"><TextSwap text={note} /></footer> : null}
      </div>
    </BlockShell>
  )
}
