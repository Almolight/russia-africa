import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './ImportBlock.css'
import { TextSwap } from '../motion/TextSwap'

export type ImportSeries = {
  key: string
  label: string
  color: string
}

export type ImportRow = {
  name: string
  /** доли 0–1, слева → направо, в порядке series */
  shares: number[]
  /** млн долл. США, как в подписи PPTX */
  total: string
  /** оверлей import_chart_bold_* в PPTX */
  bold?: boolean
}

export type ImportBlockProps = {
  status?: BlockStatus
  title: string
  info: string
  series: ImportSeries[]
  /** сверху → вниз */
  rows: ImportRow[]
  totalUnit?: string
  source: string
  width?: number | string
  height?: number | string
}

const AXIS = [0, 20, 40, 60, 80, 100]

/** «Главная группа импорта – …» — тире остаётся на первой строке, как в PPT. */
function splitImportTitle(title: string): string[] {
  if (title.includes('\n')) return title.split('\n')
  const dash = title.indexOf(' – ')
  if (dash > 0) return [title.slice(0, dash + 2), title.slice(dash + 3)]
  const ascii = title.indexOf(' - ')
  if (ascii > 0) return [title.slice(0, ascii + 2), title.slice(ascii + 3)]
  return [title]
}

/** Доли колонок графика как в PPTX plot (имена / бары / засечки / итоги). */
const COL_NAMES = 0.327
const COL_BARS = 0.533
const COL_RULER = 0.036
const COL_TOTALS = 0.104

export function ImportBlock({
  status = 'draft',
  title,
  info,
  series,
  rows,
  totalUnit = 'млн\nдолл. США',
  source,
  width = 549,
  height = 350,
}: ImportBlockProps) {
  const boxW = typeof width === 'number' ? width : 549
  const boxH = typeof height === 'number' ? height : 350
  const chartCols = `${COL_NAMES}fr ${COL_BARS}fr ${COL_RULER}fr ${COL_TOTALS}fr`
  const { ref: chartRef, chartClass } = useChartEnter(
    rows.map((r) => r.total).join('|'),
  )

  return (
    <BlockShell
      id="import"
      status={status}
      width={boxW}
      height={boxH}
      className="import-block"
    >
      <div className={`import ${chartClass}`} style={{ width: boxW, height: boxH }} ref={chartRef}>
        <h3 className="import__title">
          {splitImportTitle(title).map((line, i) => (
            <span key={i}>
              {i > 0 ? <br /> : null}
              <TextSwap text={line} />
            </span>
          ))}
        </h3>

        <p className="import__info"><TextSwap text={info} /></p>
        <div className="import__mid">
          <ul className="import__legend">
            {series.map((s) => (
              <li key={s.key}>
                <i style={{ background: s.color }} />
                <TextSwap text={s.label} />
              </li>
            ))}
          </ul>
          <div className="import__unit"><TextSwap text={totalUnit} /></div>
        </div>

        <div className="import__chart" style={{ gridTemplateColumns: chartCols }}>
          <div className="import__names">
            {rows.map((row, i) => (
              <div
                key={i}
                className={`import__name${row.bold ? ' is-bold' : ''}`}
              >
                <TextSwap text={row.name} />
              </div>
            ))}
          </div>

          <div className="import__bars">
            {rows.map((row, i) => (
              <div
                key={i}
                className="import__slot"
                role="img"
                aria-label={`${row.name}: ${row.total}`}
                style={{ ['--chart-i' as string]: i }}
              >
                <div className="import__bar">
                  {series.map((s, si) => {
                    const share = row.shares[si] ?? 0
                    if (share <= 0) return null
                    return (
                      <div
                        key={s.key}
                        className="import__seg"
                        style={{ flexGrow: share, background: s.color }}
                        title={`${s.label}: ${Math.round(share * 100)}%`}
                      />
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="import__ruler" aria-hidden>
            {rows.map((_, i) => (
              <i key={i} />
            ))}
          </div>

          <div className="import__totals">
            {rows.map((row, i) => (
              <div key={i} className="import__total">
                <NumberPopIn kind="chart" value={row.total} delayMs={i * 35} />
              </div>
            ))}
          </div>
        </div>

        <div
          className="import__axis"
          style={{ marginLeft: `${COL_NAMES * 100}%`, width: `${COL_BARS * 100}%` }}
        >
          {AXIS.map((tick) => (
            <span key={tick} style={{ left: `${tick}%` }}>
              {tick}%
            </span>
          ))}
        </div>

        <footer className="import__source"><TextSwap text={source} /></footer>
      </div>
    </BlockShell>
  )
}
