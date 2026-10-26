import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { Cell, Pie, PieChart } from 'recharts'
import './AltBlocks.css'
import { TextSwap } from '../motion/TextSwap'
import { useBlockScale } from './blockScale'

const PPI = 192

function pt(size: number | undefined, fallback: number, u = 1) {
  return (((size ?? fallback) * PPI) / 72) * u
}

/** Ширина подписи: не залезать в соседнюю колонку и за край холста. `u` — fit ячейки. */
function labelWidthPx(tile: DigitTile, tiles: DigitTile[], canvasW?: number, u = 1) {
  const x = (tile.labelX ?? tile.x) * PPI
  const y = (tile.labelY ?? tile.y) * PPI
  const canvasNative = canvasW != null && u > 0 ? canvasW / u : canvasW
  let limit = 220
  if (canvasNative && canvasNative > x + 48) limit = Math.min(limit, canvasNative - x - 2)
  for (const other of tiles) {
    if (other === tile) continue
    const ox = (other.labelX ?? other.x) * PPI
    const oy = (other.labelY ?? other.y) * PPI
    if (ox > x + 16 && Math.abs(oy - y) < 28) limit = Math.min(limit, ox - x - 6)
  }
  return Math.max(80, limit) * u
}

function scaleBox(style: CSSProperties, u: number): CSSProperties {
  if (u === 1) return style
  const next: CSSProperties = { ...style }
  for (const key of ['left', 'top', 'width', 'height'] as const) {
    const v = next[key]
    if (typeof v === 'number') next[key] = v * u
  }
  return next
}

function asPlain(v: unknown): string {
  if (v == null) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'object' && 'ru' in (v as object)) {
    return String((v as { ru?: string }).ru ?? '')
  }
  return String(v)
}

function noteStr(n: DigitNote) {
  return asPlain(n.text)
}

/** Минимальный зазор легенды от карты (дюймы). PPT-координаты не двигаем, если уже есть щель. */
const LEGEND_GAP_FROM_MAP_IN = 0.12

function legendNoteX(n: DigitNote, map?: DigitMap) {
  if (!map) return n.x
  if (n.x < 1.2) return n.x
  const mapRight = map.x + map.w
  if (n.x < mapRight + LEGEND_GAP_FROM_MAP_IN) return mapRight + LEGEND_GAP_FROM_MAP_IN
  return n.x
}

/** Легенда у карты: образец слева от подписи, по центру первой строки. */
function legendStyle(leg: DigitLegend, notes: DigitNote[], map?: DigitMap): CSSProperties {
  const ly = leg.y + (leg.kind === 'dot' ? leg.h / 2 : (leg.strokeW ?? 0.02) / 2)
  let note: DigitNote | null = null
  let best = Infinity
  for (const n of notes) {
    if ((n.x ?? 0) < 1.2) continue
    const d = Math.abs(n.y + 0.05 - ly)
    if (d < best) {
      best = d
      note = n
    }
  }
  if (!note || best > 0.35) {
    if (leg.kind === 'line') {
      return {
        left: leg.x * PPI,
        top: leg.y * PPI,
        width: leg.w * PPI,
        height: Math.max(2, (leg.strokeW ?? 0.02) * PPI),
        background: leg.color,
      }
    }
    return {
      left: leg.x * PPI,
      top: leg.y * PPI,
      width: leg.w * PPI,
      height: leg.h * PPI,
      background: leg.color,
    }
  }
  const nx = legendNoteX(note, map)
  const fontPx = pt(note.sizePt, 5)
  const lineH = fontPx * 1.15
  if (leg.kind === 'line') {
    const h = Math.max(2, (leg.strokeW ?? 0.02) * PPI)
    const w = Math.max(leg.w * PPI, 12)
    return {
      left: nx * PPI - w - 8,
      top: note.y * PPI + lineH * 0.5 - h / 2,
      width: w,
      height: h,
      background: leg.color,
    }
  }
  const size = Math.max(leg.w, leg.h) * PPI
  return {
    left: nx * PPI - size - 8,
    top: note.y * PPI + lineH * 0.5 - size / 2,
    width: size,
    height: size,
    background: leg.color,
  }
}

/**
 * Центрируем value/rank между низом подписи и верхом года.
 * Год не двигаем.
 */
function tileMetricsShiftIn(tile: DigitTile, tiles: DigitTile[], canvasW?: number, u = 1) {
  if (!tile.year) return 0
  const labelY = tile.labelY ?? tile.y
  const yearY = tile.yearY ?? tile.y + 0.18
  const labelText = asPlain(tile.label)
  const fontPx = pt(tile.labelSizePt, 8)
  const widthPx = labelWidthPx(tile, tiles, canvasW, u) / (u > 0 ? u : 1)
  const explicitLines = labelText.split('\n').length
  // оценка переносов по ширине плитки (avg ~0.55em на глиф)
  const charsPerLine = Math.max(8, Math.floor(widthPx / (fontPx * 0.52)))
  const wrapLines = Math.ceil(labelText.replace(/\n/g, '').length / charsPerLine)
  const labelLines = Math.max(explicitLines, wrapLines, 1)
  const labelH = (fontPx * (0.15 + labelLines * 1.1)) / PPI
  const numH = Math.max(0.11, (pt(tile.sizePt, 10) * 1.05) / PPI)
  const bandTop = labelY + labelH + 0.015
  const bandBot = yearY - 0.015
  const room = bandBot - bandTop
  if (room < numH + 0.03) return 0
  const centered = bandTop + (room - numH) / 2
  return Math.max(0, centered - tile.y)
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

const COL_X_TOL = 0.55

function clusterDigitCols(tiles: DigitTile[]): DigitTile[][] {
  const cols: DigitTile[][] = []
  for (const t of [...tiles].sort((a, b) => a.x - b.x || a.y - b.y)) {
    const col = cols.find((c) => Math.abs(c[0]!.x - t.x) < COL_X_TOL)
    if (col) col.push(t)
    else cols.push([t])
  }
  cols.forEach((c) => c.sort((a, b) => a.y - b.y))
  return cols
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
  const u = useBlockScale()
  const at = (inches: number) => inches * PPI * u
  const canvasW = typeof width === 'number' ? width : undefined
  const mapBox = map ? { ...map, x: titleX } : undefined
  const panel = panels[0]
  const cols = clusterDigitCols(tiles)
  const gridPanel = Boolean(panel && cols.length >= 2)
  return (
    <div className="digit" style={{ width, height }}>
      {gridPanel ? (
        <div
          className="digit__panel digit__panel--grid"
          style={{
            left: at(panel!.x),
            top: at(panel!.y),
            right: 0,
            bottom: 0,
            background: panel!.fill,
          }}
        >
          {cols.map((col, ci) => (
            <div className="digit__col" key={ci}>
              {col.map((t) => {
                const val = asPlain(t.value)
                const numPx = pt((t.sizePt ?? 10) * 1.35, 16, u)
                return (
                  <div className="digit__metric" key={`${val}-${t.x}-${t.y}`}>
                    {t.label ? (
                      <div className="digit__lbl" style={{ fontSize: pt(t.labelSizePt, 8, u) }}>
                        <TextSwap text={asPlain(t.label)} />
                      </div>
                    ) : null}
                    <div className="digit__metric-nums">
                      <span className="digit__val" style={{ fontSize: numPx }}>
                        {val}
                      </span>
                      {t.rank ? (
                        <span className="digit__rank" style={{ fontSize: numPx }}>
                          {t.rank}
                        </span>
                      ) : null}
                      {t.benchmark ? (
                        <span className="digit__bench" style={{ fontSize: numPx }}>
                          {t.benchmark}
                        </span>
                      ) : null}
                    </div>
                    {t.year || t.benchmarkLabel ? (
                      <div className="digit__metric-sub">
                        {t.year ? <span className="digit__year">{asPlain(t.year)}</span> : null}
                        {t.benchmarkLabel ? (
                          <span className="digit__bench-lbl">
                            <TextSwap text={asPlain(t.benchmarkLabel)} />
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                )
              })}
            </div>
          ))}
          {source ? (
            <footer className="digit__source">
              <TextSwap text={source} />
            </footer>
          ) : null}
        </div>
      ) : (
        panels.map((p, i) => (
          <div
            key={`panel-${i}`}
            className="digit__panel"
            style={{
              left: at(p.x),
              top: at(p.y),
              width: at(p.w),
              height: at(p.h),
              background: p.fill,
            }}
          />
        ))
      )}
      <h3
        className="digit__title"
        style={{ left: at(titleX), top: at(titleY), fontSize: pt(titleSize, 14, u) }}
      >
        <TextSwap text={title} />
      </h3>
      {mapBox ? (
        <img
          className="digit__map"
          src={mapBox.src}
          alt=""
          draggable={false}
          style={{
            left: at(mapBox.x),
            top: at(mapBox.y),
            width: at(mapBox.w),
            height: at(mapBox.h),
          }}
        />
      ) : null}
      {gridPanel
        ? null
        : tiles.map((t) => {
            const dy = tileMetricsShiftIn(t, tiles, canvasW, u)
            const val = asPlain(t.value)
            return (
              <div key={`${val}-${t.x}-${t.y}`}>
                {t.label ? (
                  <div
                    className="digit__lbl"
                    style={{
                      left: at(t.labelX ?? t.x),
                      top: at(t.labelY ?? t.y),
                      width: labelWidthPx(t, tiles, canvasW, u),
                      fontSize: pt(t.labelSizePt, 8, u),
                    }}
                  >
                    <TextSwap text={asPlain(t.label)} />
                  </div>
                ) : null}
                <div
                  className="digit__val"
                  style={{ left: at(t.x), top: at(t.y + dy), fontSize: pt(t.sizePt, 16, u) }}
                >
                  {val}
                </div>
                {t.rank ? (
                  <div
                    className="digit__rank"
                    style={{
                      left: at(t.rankX ?? t.x + 0.35),
                      top: at((t.rankY ?? t.y) + dy),
                      fontSize: t.sizePt != null && t.sizePt < 9 ? pt(t.sizePt, 16, u) : undefined,
                    }}
                  >
                    {t.rank}
                  </div>
                ) : null}
                {t.year ? (
                  <div
                    className="digit__year"
                    style={{
                      left: at(t.yearX ?? t.x),
                      top: at(t.yearY ?? t.y + 0.18),
                    }}
                  >
                    {t.year}
                  </div>
                ) : null}
                {t.benchmark ? (
                  <div
                    className="digit__bench"
                    style={{
                      left: at(t.benchX ?? t.x + 0.55),
                      top: at((t.benchY ?? t.y) + dy),
                      fontSize: t.sizePt != null && t.sizePt < 9 ? pt(t.sizePt, 16, u) : undefined,
                    }}
                  >
                    {t.benchmark}
                  </div>
                ) : null}
                {t.benchmarkLabel ? (
                  <div
                    className="digit__bench-lbl"
                    style={{
                      left: at(t.benchLabelX ?? t.x + 0.55),
                      top: at(t.benchLabelY ?? t.y + 0.18),
                    }}
                  >
                    <TextSwap text={asPlain(t.benchmarkLabel)} />
                  </div>
                ) : null}
              </div>
            )
          })}
      {legends.map((leg, i) =>
        leg.kind === 'line' ? (
          <i key={`leg-${i}`} className="digit__leg-line" style={scaleBox(legendStyle(leg, notes, mapBox), u)} />
        ) : (
          <i key={`leg-${i}`} className="digit__leg-dot" style={scaleBox(legendStyle(leg, notes, mapBox), u)} />
        ),
      )}
      {notes.map((n) => (
        <div
          key={`${n.x}-${n.y}-${noteStr(n).slice(0, 12)}`}
          className="digit__note"
          style={{
            left: at(legendNoteX(n, mapBox)),
            top: at(n.y),
            width: n.w ? at(n.w) : undefined,
            fontSize: pt(n.sizePt, 8, u),
          }}
        >
          <TextSwap text={noteStr(n)} />
        </div>
      ))}
      {!gridPanel && source ? (
        <footer
          className="digit__source"
          style={
            sourceX != null && sourceY != null
              ? { left: at(sourceX), top: at(sourceY), bottom: 'auto' }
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
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || !height) return
    el.style.transform = 'none'
    el.style.width = `${width ?? el.clientWidth}px`
    const need = el.scrollHeight
    if (need > height + 1) {
      const s = height / need
      el.style.transform = `scale(${s})`
      el.style.transformOrigin = 'top left'
      el.style.width = `${(width ?? el.clientWidth) / s}px`
    }
  }, [title, comment, source, charts, width, height])
  const tight = (height ?? 300) < 280
  const pieW = tight ? 112 : 148
  const pieH = tight ? 72 : 108
  return (
    <div className="food-alt" ref={ref} style={{ width, height }}>
      {title ? <h3 className="alt__title"><TextSwap text={title} /></h3> : null}
      {comment ? <p className="food-alt__comment"><TextSwap text={comment} /></p> : null}
      <div className="food-alt__charts">
        {charts.map((chart, ci) => {
          const sum = chart.slices.reduce((acc, s) => acc + s.value, 0)
          return (
            <section key={ci} className="food-alt__chart">
              <h4><TextSwap text={chart.title} /></h4>
              <PieChart width={pieW} height={pieH}>
                <Pie
                  data={chart.slices}
                  dataKey="value"
                  nameKey="name"
                  cx={pieW / 2}
                  cy={pieH / 2}
                  innerRadius={tight ? 16 : 26}
                  outerRadius={tight ? 30 : 44}
                  startAngle={90}
                  endAngle={-270}
                  stroke="#fff"
                  strokeWidth={1}
                  isAnimationActive={false}
                >
                  {chart.slices.map((s, i) => (
                    <Cell key={i} fill={s.color} stroke="#fff" />
                  ))}
                </Pie>
              </PieChart>
              <ul>
                {chart.slices.map((s, i) => (
                  <li key={i}>
                    <i style={{ background: s.color }} />
                    <TextSwap text={s.name} />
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
        {items.map((it, i) => (
          <li key={i}>
            <span className="agro-alt__name"><TextSwap text={it.name} /></span>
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

export function RailsAltBlock({
  title,
  lead,
  body,
  nativeW,
  nativeH,
  pieces,
  width = 0,
  height = 0,
}: RailsAltProps & { nativeW?: number; nativeH?: number; pieces?: FracBox[] }) {
  if (pieces?.length) {
    return (
      <div className="rails-alt rails-alt--abs" style={{ width, height }}>
        {pieces.map((box, i) => (
          <p key={i} style={fracStyle(box, width, height, nativeW, nativeH)}>
            <TextSwap text={box.text ?? ''} />
          </p>
        ))}
      </div>
    )
  }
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
  nativeW?: number
  nativeH?: number
  pieces?: FracBox[]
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
  nativeW,
  nativeH,
  pieces,
  width = 0,
  height = 0,
}: TopComAltProps) {
  if (pieces?.length) {
    return (
      <div className="topcom-alt topcom-alt--abs" style={{ width, height }}>
        {pieces.map((box, i) => {
          const strong = box.role === 'share' || box.role === 'rank' || box.role === 'title'
          return (
            <p
              key={i}
              style={{
                ...fracStyle({ ...box, bold: box.bold || strong }, width, height, nativeW, nativeH),
                color: box.role === 'share' ? '#112c3f' : box.role === 'rank' ? '#9a4937' : undefined,
              }}
            >
              <TextSwap text={box.text ?? ''} />
            </p>
          )
        })}
      </div>
    )
  }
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

type FracBox = {
  text?: string
  x: number
  y: number
  w: number
  h: number
  sizePt?: number
  bold?: boolean
  role?: string
}

type EconCell = {
  text?: string
  fill?: string
  color?: string
  x: number
  y: number
  w: number
  h: number
  sizePt?: number
}

function fracFont(box: { sizePt?: number }, width: number, height: number, nativeW?: number, nativeH?: number) {
  if (!box.sizePt || !nativeW || !nativeH) return 13
  const scale = Math.min(width / (nativeW * PPI), height / (nativeH * PPI))
  return box.sizePt * (PPI / 72) * scale
}

function fracStyle(
  box: FracBox,
  width: number,
  height: number,
  nativeW?: number,
  nativeH?: number,
): CSSProperties {
  return {
    position: 'absolute',
    left: `${box.x * 100}%`,
    top: `${box.y * 100}%`,
    width: `${box.w * 100}%`,
    height: `${box.h * 100}%`,
    margin: 0,
    fontSize: fracFont(box, width, height, nativeW, nativeH),
    lineHeight: 1.05,
    fontWeight: box.bold ? 700 : 400,
    overflow: 'hidden',
    whiteSpace: 'pre-line',
  }
}

export type StrEconProps = {
  title?: string
  subtitle?: string
  sector?: string
  source?: string
  nativeW?: number
  nativeH?: number
  titleBox?: FracBox
  subtitleBox?: FracBox
  sectorBox?: FracBox
  sourceBox?: FracBox
  cells?: EconCell[]
  width?: number
  height?: number
}

export function StrEconBlock({
  title,
  subtitle,
  sector,
  source,
  nativeW,
  nativeH,
  titleBox,
  subtitleBox,
  sectorBox,
  sourceBox,
  cells,
  width = 0,
  height = 0,
}: StrEconProps) {
  const laidOut = Boolean(titleBox || subtitleBox || cells?.length)
  if (!laidOut) {
    return (
      <div className="str-econ" style={{ width, height }}>
        {title ? <h3 className="alt__title"><TextSwap text={title} /></h3> : null}
        {subtitle ? <p className="alt__info"><TextSwap text={subtitle} /></p> : null}
        {sector ? <p className="str-econ__sector"><TextSwap text={sector} /></p> : null}
        {source ? <footer className="alt__source"><TextSwap text={source} /></footer> : null}
      </div>
    )
  }
  const texts = [titleBox, subtitleBox, sectorBox, sourceBox].filter((b): b is FracBox => Boolean(b?.text))
  return (
    <div className="str-econ str-econ--abs" style={{ width, height }}>
      {(cells ?? []).map((cell, i) => (
        <div
          key={i}
          className="treemap-cell"
          style={{
            position: 'absolute',
            left: `${cell.x * 100}%`,
            top: `${cell.y * 100}%`,
            width: `${cell.w * 100}%`,
            height: `${cell.h * 100}%`,
            background: cell.fill ?? '#112C3F',
            color: cell.color ?? '#fff',
            fontSize: fracFont(cell, width, height, nativeW, nativeH),
            padding: '1px 2px',
            zIndex: 1,
          }}
        >
          <TextSwap text={cell.text ?? ''} />
        </div>
      ))}
      {texts.map((box, i) => (
        <p key={i} className="str-econ__abs" style={{ ...fracStyle(box, width, height, nativeW, nativeH), zIndex: 2 }}>
          <TextSwap text={box.text ?? ''} />
        </p>
      ))}
    </div>
  )
}

export type PortsAltProps = {
  title?: string
  subtitle?: string
  nativeW?: number
  nativeH?: number
  pieces?: FracBox[]
  width?: number
  height?: number
}

export function PortsAltBlock({
  nativeW,
  nativeH,
  pieces,
  width = 0,
  height = 0,
}: PortsAltProps) {
  return (
    <div className="ports-alt" style={{ width, height }}>
      {(pieces ?? []).map((box, i) => (
        <p key={i} className={`ports-alt__${box.role ?? 'text'}`} style={fracStyle(box, width, height, nativeW, nativeH)}>
          <TextSwap text={box.text ?? ''} />
        </p>
      ))}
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
      <TextSwap text={text ?? ''} />
    </div>
  )
}
