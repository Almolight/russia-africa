import { Cell, Pie, PieChart } from 'recharts'
import './AltBlocks.css'
import { TextSwap } from '../motion/TextSwap'

const PPI = 192

function pt(size: number | undefined, fallback: number) {
  return ((size ?? fallback) * PPI) / 72
}

/** Ширина подписи: не залезать в соседнюю колонку и за край холста. */
function labelWidthPx(tile: DigitTile, tiles: DigitTile[], canvasW?: number) {
  const x = (tile.labelX ?? tile.x) * PPI
  const y = (tile.labelY ?? tile.y) * PPI
  let limit = 220
  if (canvasW && canvasW > x + 48) limit = Math.min(limit, canvasW - x - 2)
  for (const other of tiles) {
    if (other === tile) continue
    const ox = (other.labelX ?? other.x) * PPI
    const oy = (other.labelY ?? other.y) * PPI
    if (ox > x + 16 && Math.abs(oy - y) < 28) limit = Math.min(limit, ox - x - 6)
  }
  return Math.max(80, limit)
}

type DigitTile = {
  value: string
  label?: string
  x: number
  y: number
  labelX?: number
  labelY?: number
  rank?: string
  rankX?: number
  rankY?: number
  year?: string
  yearX?: number
  yearY?: number
  benchmark?: string
  benchX?: number
  benchY?: number
  benchmarkLabel?: string
  benchLabelX?: number
  benchLabelY?: number
  sizePt?: number
  labelSizePt?: number
}

type DigitMap = { src: string; x: number; y: number; w: number; h: number }

type DigitNote = { text: string; x: number; y: number; w?: number; sizePt?: number }

type DigitLegend =
  | { kind: 'line'; x: number; y: number; w: number; color: string; strokeW?: number }
  | { kind: 'dot'; x: number; y: number; w: number; h: number; color: string }

export type DigitBlockProps = {
  title?: string
  titleX?: number
  titleY?: number
  titleSize?: number
  source?: string
  sourceX?: number
  sourceY?: number
  tiles: DigitTile[]
  notes?: DigitNote[]
  legends?: DigitLegend[]
  panels?: { x: number; y: number; w: number; h: number; fill: string }[]
  map?: DigitMap
  width?: number
  height?: number
}

export function DigitBlock({
  title = 'Цифровая экономика',
  titleX = 0,
  titleY = 0,
  titleSize,
  source,
  sourceX,
  sourceY,
  tiles,
  notes = [],
  legends = [],
  panels = [],
  map,
  width,
  height,
}: DigitBlockProps) {
  return (
    <div className="digit" style={{ width, height }}>
      {panels.map((p, i) => (
        <div
          key={`panel-${i}`}
          className="digit__panel"
          style={{
            left: p.x * PPI,
            top: p.y * PPI,
            width: p.w * PPI,
            height: p.h * PPI,
            background: p.fill,
          }}
        />
      ))}
      <h3
        className="digit__title"
        style={{ left: titleX * PPI, top: titleY * PPI, fontSize: pt(titleSize, 14) }}
      >
        <TextSwap text={title} />
      </h3>
      {map ? (
        <img
          className="digit__map"
          src={map.src}
          alt=""
          style={{
            left: map.x * PPI,
            top: map.y * PPI,
            width: map.w * PPI,
            height: map.h * PPI,
          }}
        />
      ) : null}
      {tiles.map((t) => (
        <div key={`${t.value}-${t.x}-${t.y}`}>
          {t.label ? (
            <div
              className="digit__lbl"
              style={{
                left: (t.labelX ?? t.x) * PPI,
                top: (t.labelY ?? t.y) * PPI,
                width: labelWidthPx(t, tiles, width),
                fontSize: pt(t.labelSizePt, 8),
              }}
            >
              <TextSwap text={t.label} />
            </div>
          ) : null}
          <div
            className="digit__val"
            style={{ left: t.x * PPI, top: t.y * PPI, fontSize: pt(t.sizePt, 16) }}
          >
            {t.value}
          </div>
          {t.rank ? (
            <div
              className="digit__rank"
              style={{
                left: (t.rankX ?? t.x + 0.35) * PPI,
                top: (t.rankY ?? t.y) * PPI,
                fontSize: t.sizePt != null && t.sizePt < 9 ? pt(t.sizePt, 16) : undefined,
              }}
            >
              {t.rank}
            </div>
          ) : null}
          {t.year ? (
            <div
              className="digit__year"
              style={{ left: (t.yearX ?? t.x) * PPI, top: (t.yearY ?? t.y + 0.18) * PPI }}
            >
              {t.year}
            </div>
          ) : null}
          {t.benchmark ? (
            <div
              className="digit__bench"
              style={{
                left: (t.benchX ?? t.x + 0.55) * PPI,
                top: (t.benchY ?? t.y) * PPI,
                fontSize: t.sizePt != null && t.sizePt < 9 ? pt(t.sizePt, 16) : undefined,
              }}
            >
              {t.benchmark}
            </div>
          ) : null}
          {t.benchmarkLabel ? (
            <div
              className="digit__bench-lbl"
              style={{
                left: (t.benchLabelX ?? t.x + 0.55) * PPI,
                top: (t.benchLabelY ?? t.y + 0.18) * PPI,
              }}
            >
              <TextSwap text={t.benchmarkLabel} />
            </div>
          ) : null}
        </div>
      ))}
      {legends.map((leg, i) =>
        leg.kind === 'line' ? (
          <i
            key={`leg-${i}`}
            className="digit__leg-line"
            style={{
              left: leg.x * PPI,
              top: leg.y * PPI,
              width: leg.w * PPI,
              height: Math.max(2, (leg.strokeW ?? 0.02) * PPI),
              background: leg.color,
            }}
          />
        ) : (
          <i
            key={`leg-${i}`}
            className="digit__leg-dot"
            style={{
              left: leg.x * PPI,
              top: leg.y * PPI,
              width: leg.w * PPI,
              height: leg.h * PPI,
              background: leg.color,
            }}
          />
        ),
      )}
      {notes.map((n) => (
        <div
          key={`${n.x}-${n.y}-${n.text.slice(0, 12)}`}
          className="digit__note"
          style={{
            left: n.x * PPI,
            top: n.y * PPI,
            width: n.w ? n.w * PPI : undefined,
            fontSize: pt(n.sizePt, 8),
          }}
        >
          <TextSwap text={n.text} />
        </div>
      ))}
      {source ? (
        <footer
          className="digit__source"
          style={
            sourceX != null && sourceY != null
              ? { left: sourceX * PPI, top: sourceY * PPI, bottom: 'auto' }
              : undefined
          }
        >
          <TextSwap text={source} />
        </footer>
      ) : null}
    </div>
  )
}

type Slice = { name: string; value: number; color: string }

function pctOf(value: number, sum: number) {
  if (!sum) return '0%'
  return `${Math.round((value / sum) * 100)}%`
}

export type FoodAltProps = {
  title?: string
  comment?: string
  source?: string
  charts: { title: string; slices: Slice[] }[]
  width?: number
  height?: number
}

export function FoodAltBlock({ title, comment, source, charts, width, height }: FoodAltProps) {
  return (
    <div className="food-alt" style={{ width, height }}>
      {title ? <h3 className="alt__title"><TextSwap text={title} /></h3> : null}
      {comment ? <p className="food-alt__comment"><TextSwap text={comment} /></p> : null}
      <div className="food-alt__charts">
        {charts.map((chart) => {
          const sum = chart.slices.reduce((acc, s) => acc + s.value, 0)
          return (
            <section key={chart.title} className="food-alt__chart">
              <h4>{chart.title}</h4>
              <PieChart width={148} height={108}>
                <Pie
                  data={chart.slices}
                  dataKey="value"
                  nameKey="name"
                  cx={74}
                  cy={52}
                  innerRadius={26}
                  outerRadius={44}
                  startAngle={90}
                  endAngle={-270}
                  stroke="#fff"
                  strokeWidth={1}
                  isAnimationActive={false}
                >
                  {chart.slices.map((s) => (
                    <Cell key={s.name} fill={s.color} stroke="#fff" />
                  ))}
                </Pie>
              </PieChart>
              <ul>
                {chart.slices.map((s) => (
                  <li key={s.name}>
                    <i style={{ background: s.color }} />
                    <span>{s.name}</span>
                    <b>{pctOf(s.value, sum)}</b>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
      {source ? <footer className="alt__source"><TextSwap text={source} /></footer> : null}
    </div>
  )
}

type AgroAltItem = { name: string; value: number }

export type AgroAltProps = {
  title?: string
  info?: string
  source?: string
  items: AgroAltItem[]
  barColor?: string
  xMax?: number
  width?: number
  height?: number
}

function ruNum(value: number) {
  return value.toLocaleString('ru-RU', { maximumFractionDigits: 2 })
}

export function AgroAltBlock({
  title,
  info,
  source,
  items,
  barColor = '#4190CB',
  xMax,
  width,
  height,
}: AgroAltProps) {
  const max = xMax && xMax > 0 ? xMax : Math.max(...items.map((it) => it.value), 1)
  return (
    <div className="agro-alt" style={{ width, height }}>
      {title ? <h3 className="alt__title"><TextSwap text={title} /></h3> : null}
      {info ? <p className="alt__info"><TextSwap text={info} /></p> : null}
      <ul className="agro-alt__rows">
        {items.map((it) => (
          <li key={it.name}>
            <span className="agro-alt__name">{it.name}</span>
            <span className="agro-alt__track">
              <i style={{ width: `${Math.min(100, (it.value / max) * 100)}%`, background: barColor }} />
            </span>
            <span className="agro-alt__val">{ruNum(it.value)}</span>
          </li>
        ))}
      </ul>
      {source ? <footer className="alt__source"><TextSwap text={source} /></footer> : null}
    </div>
  )
}

export type RailsAltProps = {
  title?: string
  lead?: string
  body?: string
  width?: number
  height?: number
}

export function RailsAltBlock({ title, lead, body, width, height }: RailsAltProps) {
  return (
    <div className="rails-alt" style={{ width, height }}>
      {title ? <h3 className="alt__title"><TextSwap text={title} /></h3> : null}
      {lead ? <p className="rails-alt__lead"><TextSwap text={lead} /></p> : null}
      {body ? <p className="rails-alt__body"><TextSwap text={body} /></p> : null}
    </div>
  )
}

export type TopComAltProps = {
  title?: string
  info?: string
  share?: string
  rank?: string
  placeLabel?: string
  text?: string
  source?: string
  width?: number
  height?: number
}

export function TopComAltBlock({
  title,
  info,
  share,
  rank,
  placeLabel,
  text,
  source,
  width,
  height,
}: TopComAltProps) {
  return (
    <div className="topcom-alt" style={{ width, height }}>
      {title ? <h3 className="alt__title"><TextSwap text={title} /></h3> : null}
      {info ? <p className="alt__info"><TextSwap text={info} /></p> : null}
      <div className="topcom-alt__kpi">
        {share ? <div className="topcom-alt__share">{share}</div> : null}
        {rank ? (
          <div className="topcom-alt__rank">
            <b>{rank}</b>
            {placeLabel ? <span><TextSwap text={placeLabel} /></span> : null}
          </div>
        ) : null}
      </div>
      {text ? <p className="topcom-alt__text"><TextSwap text={text} /></p> : null}
      {source ? <footer className="alt__source"><TextSwap text={source} /></footer> : null}
    </div>
  )
}

export type StrEconProps = {
  title?: string
  subtitle?: string
  sector?: string
  source?: string
  width?: number
  height?: number
}

export function StrEconBlock({ title, subtitle, sector, source, width, height }: StrEconProps) {
  return (
    <div className="str-econ" style={{ width, height }}>
      {title ? <h3 className="alt__title"><TextSwap text={title} /></h3> : null}
      {subtitle ? <p className="alt__info"><TextSwap text={subtitle} /></p> : null}
      {sector ? <p className="str-econ__sector"><TextSwap text={sector} /></p> : null}
      {source ? <footer className="alt__source"><TextSwap text={source} /></footer> : null}
    </div>
  )
}

export function TreemapCell({
  text,
  fill,
  color,
  width,
  height,
}: {
  text?: string
  fill?: string
  color?: string
  width: number
  height: number
}) {
  return (
    <div
      className="treemap-cell"
      style={{ width, height, background: fill ?? '#112C3F', color: color ?? '#fff' }}
    >
      {text}
    </div>
  )
}
