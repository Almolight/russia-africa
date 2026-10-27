import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import './AltBlocks.css'
import '../blocks/AgroBlock.css'
import { axisLine, plotFoot, tickLine } from '../blocks/shared/chartAxis'
import { BlockShell, type BlockStatus } from '../blocks/shared/BlockShell'
import { makeAxisTickPop } from '../motion/AxisTickPop'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { useChartEnter } from '../motion/useChartEnter'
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
  for (const key of ['left', 'top', 'width', 'height', 'borderWidth'] as const) {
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
    return digitDotBox(leg.x * PPI, leg.y * PPI, Math.max(leg.w, leg.h) * PPI, leg)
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
  return digitDotBox(
    nx * PPI - size - 8,
    note.y * PPI + lineH * 0.5 - size / 2,
    size,
    leg,
  )
}

/** Красный маркер столицы в PPT — заливка + чёрная обводка овала. */
function digitDotBox(
  left: number,
  top: number,
  size: number,
  leg: Extract<DigitLegend, { kind: 'dot' }>,
): CSSProperties {
  const sw = Math.max(1, Math.round((leg.strokeW ?? 0.0104) * PPI))
  return {
    left,
    top,
    width: size,
    height: size,
    background: leg.color,
    borderWidth: sw,
    borderStyle: 'solid',
    borderColor: leg.stroke ?? '#000',
    boxSizing: 'border-box',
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

function isWordDigitVal(val: string) {
  return /[A-Za-zÀ-ÿА-Яа-яЁё]/.test(val)
}

/** Статусы вроде «План/пилот» в PPT мельче «Межсекторная» — в колонке один кегль. */
function digitValueSizePt(tile: DigitTile, col: DigitTile[]) {
  if (!isWordDigitVal(asPlain(tile.value))) return tile.sizePt ?? 10
  const pts = col.filter((t) => isWordDigitVal(asPlain(t.value))).map((t) => t.sizePt ?? 9)
  return Math.max(9, ...pts)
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

const EDGE_PAD_PX = 12

/** Макс. карта в ячейке: верх/лево как сейчас, пропорции те же, зазор до легенды/панели/низа. */
function growDigitMap(
  map: DigitMap,
  titleX: number,
  panelX: number | undefined,
  notes: DigitNote[],
  legends: DigitLegend[],
  canvasWIn: number,
  canvasHIn: number,
  u: number,
): { map: DigitMap; legendShift: number } {
  const mapX = titleX
  const mapY = map.y
  const mapRight = mapX + map.w
  let legendLeft = Infinity
  let legendRight = 0
  for (const n of notes) {
    if ((n.x ?? 0) < 1.2) continue
    legendLeft = Math.min(legendLeft, n.x)
    legendRight = Math.max(legendRight, n.x + (n.w ?? 0.7))
  }
  for (const leg of legends) {
    legendLeft = Math.min(legendLeft, leg.x)
    const lw = leg.kind === 'line' ? leg.w : Math.max(leg.w, leg.h)
    legendRight = Math.max(legendRight, leg.x + lw)
  }
  const gapML = Number.isFinite(legendLeft) ? Math.max(0, legendLeft - mapRight) : 0.12
  const padIn = EDGE_PAD_PX / (PPI * (u > 0 ? u : 1))
  const hardRight = panelX != null ? panelX - padIn : canvasWIn - padIn
  const legendW = Number.isFinite(legendLeft) ? Math.max(0, legendRight - legendLeft) : 0
  const maxW = Math.max(map.w, hardRight - gapML - legendW - mapX)
  const maxH = Math.max(map.h, canvasHIn - padIn - mapY)
  const scale = Math.max(1, Math.min(maxW / map.w, maxH / map.h))
  if (scale <= 1.002) return { map: { ...map, x: mapX }, legendShift: 0 }
  return {
    map: { ...map, x: mapX, w: map.w * scale, h: map.h * scale },
    legendShift: (scale - 1) * map.w,
  }
}

type DigitNote = { text: string; x: number; y: number; w?: number; sizePt?: number }

type DigitLegend =
  | { kind: 'line'; x: number; y: number; w: number; color: string; strokeW?: number }
  | { kind: 'dot'; x: number; y: number; w: number; h: number; color: string; stroke?: string; strokeW?: number }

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
  const padX = EDGE_PAD_PX * u
  const atX = (inches: number) => at(inches) + padX
  const canvasW = typeof width === 'number' ? width : undefined
  const canvasWIn = canvasW != null && u > 0 ? canvasW / (PPI * u) : 10
  const canvasHIn =
    typeof height === 'number' && u > 0 ? height / (PPI * u) : (map ? map.y + map.h : 2)
  const grown = map
    ? growDigitMap(map, titleX, panels[0]?.x, notes, legends, canvasWIn, canvasHIn, u)
    : { map: undefined as DigitMap | undefined, legendShift: 0 }
  const mapBox = grown.map
  const notesFit =
    grown.legendShift > 0
      ? notes.map((n) => ((n.x ?? 0) >= 1.2 ? { ...n, x: n.x + grown.legendShift } : n))
      : notes
  const legendsFit =
    grown.legendShift > 0
      ? legends.map((leg) => ({ ...leg, x: leg.x + grown.legendShift }))
      : legends
  const panel = panels[0]
  const cols = clusterDigitCols(tiles)
  const gridPanel = Boolean(panel && cols.length >= 2)
  return (
    <div className="digit" style={{ width, height }}>
      {gridPanel ? (
        <div
          className="digit__panel digit__panel--grid"
          style={{
            left: atX(panel!.x),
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
                const numPx = pt(digitValueSizePt(t, col) * 1.35, 16, u)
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
              left: atX(p.x),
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
        style={{ left: atX(titleX), top: at(titleY), fontSize: pt(titleSize, 14, u) }}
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
            left: atX(mapBox.x),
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
            const col = cols.find((c) => c.includes(t)) ?? [t]
            const valPt = digitValueSizePt(t, col)
            return (
              <div key={`${val}-${t.x}-${t.y}`}>
                {t.label ? (
                  <div
                    className="digit__lbl"
                    style={{
                      left: atX(t.labelX ?? t.x),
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
                  style={{ left: atX(t.x), top: at(t.y + dy), fontSize: pt(valPt, 16, u) }}
                >
                  {val}
                </div>
                {t.rank ? (
                  <div
                    className="digit__rank"
                    style={{
                      left: atX(t.rankX ?? t.x + 0.35),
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
                      left: atX(t.yearX ?? t.x),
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
                      left: atX(t.benchX ?? t.x + 0.55),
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
                      left: atX(t.benchLabelX ?? t.x + 0.55),
                      top: at(t.benchLabelY ?? t.y + 0.18),
                    }}
                  >
                    <TextSwap text={asPlain(t.benchmarkLabel)} />
                  </div>
                ) : null}
              </div>
            )
          })}
      {legendsFit.map((leg, i) => {
        const box = scaleBox(legendStyle(leg, notesFit, mapBox), u)
        if (typeof box.left === 'number') box.left += padX
        return leg.kind === 'line' ? (
          <i key={`leg-${i}`} className="digit__leg-line" style={box} />
        ) : (
          <i key={`leg-${i}`} className="digit__leg-dot" style={box} />
        )
      })}
      {notesFit.map((n) => (
        <div
          key={`${n.x}-${n.y}-${noteStr(n).slice(0, 12)}`}
          className="digit__note"
          style={{
            left: atX(legendNoteX(n, mapBox)),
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
              ? { left: atX(sourceX), top: at(sourceY), bottom: 'auto' }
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

type PieMark = {
  pct: number
  x: number
  y: number
  anchor: 'start' | 'middle' | 'end'
}

/** Центр каждой цифры на одной окружности, по середине сектора. */
function pieMarks(slices: Slice[], cx: number, cy: number, r: number): PieMark[] {
  const sum = slices.reduce((a, s) => a + s.value, 0) || 1
  const maxValue = Math.max(...slices.map((s) => s.value))
  let acc = 90
  return slices.map((s) => {
    const sweep = (s.value / sum) * 360
    const start = acc
    let mid = start - sweep / 2
    acc -= sweep
    const midCos = Math.cos((-mid * Math.PI) / 180)
    if (s.value === maxValue && s.value / sum >= 0.35 && midCos < -0.45) {
      mid = start - sweep * 0.72
    }
    const rad = (-mid * Math.PI) / 180
    return {
      pct: Math.round((s.value / sum) * 100),
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
      anchor: 'middle',
    }
  })
}

function FoodAltPie({
  slices,
  show,
  anim,
  box,
  hostRef,
}: {
  slices: Slice[]
  show: boolean
  anim: ReturnType<typeof useChartEnter>['anim']
  box: number
  hostRef: (el: HTMLDivElement | null) => void
}) {
  const cx = box / 2
  const cy = box / 2
  const pad = Math.max(7, Math.round(box * 0.07))
  const outer = Math.max(16, box / 2 - pad)
  const inner = outer * 0.58
  const fs = Math.max(9, Math.min(11, Math.round(box * 0.065)))
  const marks = box > 0 ? pieMarks(slices, cx, cy, outer + Math.round(fs * 0.55) + 4) : []
  return (
    <div className="food-alt__ring" ref={hostRef}>
      {show && box > 0 ? (
        <PieChart width={box} height={box} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
          <Pie
            data={slices}
            dataKey="value"
            nameKey="name"
            cx={cx}
            cy={cy}
            innerRadius={inner}
            outerRadius={outer}
            startAngle={90}
            endAngle={-270}
            stroke="#fff"
            strokeWidth={2}
            {...anim}
          >
            {slices.map((s, i) => (
              <Cell key={i} fill={s.color} stroke="#fff" strokeWidth={2} />
            ))}
          </Pie>
        </PieChart>
      ) : null}
      {box > 0 ? (
        <svg className="food-alt__labels" width={box} height={box} overflow="visible">
          {show
            ? marks.map((m, i) => {
                if (m.pct < 7) return null
                const label = `${m.pct}%`
                return (
                  <text
                    key={i}
                    x={m.x}
                    y={m.y}
                    textAnchor={m.anchor}
                    dominantBaseline="central"
                    className="food-alt__pct"
                    fontSize={fs}
                    fontWeight={700}
                    fontFamily="Arial, Helvetica, sans-serif"
                    fill="#111"
                  >
                    {label}
                  </text>
                )
              })
            : null}
        </svg>
      ) : null}
    </div>
  )
}

export type FoodAltProps = {
  status?: BlockStatus
  sectionTitle?: string
  title?: string
  comment?: string
  source?: string
  charts: { title: string; slices: Slice[] }[]
  width?: number
  height?: number
}

export function FoodAltBlock({
  status = 'draft',
  sectionTitle,
  title,
  comment,
  source,
  charts,
  width,
  height,
}: FoodAltProps) {
  const { ref: chartRef, chartOn, charts: motionOn, anim } = useChartEnter(
    charts.flatMap((c) => c.slices.map((s) => s.value)).join('|'),
  )
  const show = chartOn || !motionOn
  const hosts = useRef<(HTMLDivElement | null)[]>([])
  const [pieBox, setPieBox] = useState(0)
  useLayoutEffect(() => {
    const apply = () => {
      const sizes = hosts.current
        .filter((el): el is HTMLDivElement => Boolean(el))
        .map((el) => Math.floor(Math.min(el.clientWidth, el.clientHeight)))
        .filter((n) => n > 0)
      if (!sizes.length) return
      const next = Math.min(...sizes)
      setPieBox((prev) => (prev === next ? prev : next))
    }
    apply()
    const ro = new ResizeObserver(apply)
    hosts.current.forEach((el) => el && ro.observe(el))
    return () => ro.disconnect()
  }, [charts.length])
  return (
    <BlockShell id="food-alt" status={status} width={width} height={height} className="food-alt-block">
      <div className="food-alt">
        {sectionTitle ? (
          <h2 className="food-alt__section"><TextSwap text={sectionTitle} /></h2>
        ) : null}
        {title ? <h3 className="food-alt__headline"><TextSwap text={title} /></h3> : null}
        <div className="food-alt__charts" ref={chartRef}>
          {charts.map((chart, ci) => (
            <section key={ci} className="food-alt__chart">
              <h4><TextSwap text={chart.title} /></h4>
              <div className="food-alt__plot">
                <FoodAltPie
                  slices={chart.slices}
                  show={show}
                  anim={anim}
                  box={pieBox}
                  hostRef={(el) => {
                    hosts.current[ci] = el
                  }}
                />
                <ul className="food-alt__legend">
                  {chart.slices.map((s, i) => (
                    <li key={i}>
                      <i style={{ background: s.color }} />
                      <TextSwap text={s.name} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ))}
        </div>
        {comment ? <p className="food-alt__comment"><TextSwap text={comment} /></p> : null}
        {source ? <footer className="food-alt__source"><TextSwap text={source} /></footer> : null}
      </div>
    </BlockShell>
  )
}

type AgroAltItem = { name: string; value: number }

type AgroLbl = {
  x?: unknown
  y?: unknown
  width?: unknown
  height?: unknown
  value?: unknown
}

function agroNum(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return undefined
}

function AgroAltBarLabel({ x, y, width, height, value }: AgroLbl) {
  const n = agroNum(value)
  const w = agroNum(width) ?? 0
  const h = agroNum(height) ?? 0
  if (n == null || n <= 0 || w < 8) return null
  return (
    <ChartNumberSvg
      x={(agroNum(x) ?? 0) + w / 2}
      y={(agroNum(y) ?? 0) + h / 2}
      value={String(Math.round(n))}
      className="agro__seg-label"
      width={Math.max(22, Math.min(w, 48))}
      height={Math.max(16, Math.min(h, 22))}
    />
  )
}

export type AgroAltProps = {
  status?: BlockStatus
  title?: string
  info?: string
  source?: string
  items: AgroAltItem[]
  barColor?: string
  xMax?: number
  xTicks?: number[]
  width?: number
  height?: number
}

export function AgroAltBlock({
  status = 'draft',
  title,
  info,
  source,
  items,
  barColor = '#4190CB',
  xMax,
  xTicks,
  width,
  height,
}: AgroAltProps) {
  const max = xMax && xMax > 0 ? xMax : Math.max(...items.map((it) => it.value), 1)
  const data = items.map((it) => ({ name: it.name, value: it.value }))
  const ticks =
    xTicks && xTicks.length > 0
      ? xTicks
      : [0, 50, 100, 150, 200].filter((t) => t <= Math.max(max, 200))
  const u = useBlockScale()
  const { ref: chartRef, chartClass } = useChartEnter(items.map((it) => it.value).join('|'))
  const xTick = useMemo(
    () =>
      makeAxisTickPop({
        fontSize: 15 * u,
        fill: '#000',
        dy: 2,
        height: Math.round(16 * u),
      }),
    [u],
  )
  return (
    <BlockShell id="agro-alt" status={status} width={width} height={height} className="agro-block agro-alt-block">
      <div className="agro agro--alt">
        {title ? <h3 className="agro__title"><TextSwap text={title} /></h3> : null}
        {info ? <p className="agro__subtitle"><TextSwap text={info} /></p> : null}
        <div className="agro__body">
          <ul className="agro__names" aria-hidden>
            {items.map((it, i) => (
              <li key={i}>
                <TextSwap text={it.name} />
              </li>
            ))}
          </ul>
          <div className={`agro__chart ${chartClass}`} ref={chartRef}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={data}
                margin={{ top: 4 * u, right: 8 * u, left: 12 * u, bottom: 2 }}
                barCategoryGap="18%"
              >
                <XAxis
                  type="number"
                  domain={[0, max]}
                  ticks={ticks}
                  interval={0}
                  tick={xTick}
                  height={plotFoot(u)}
                  axisLine={axisLine}
                  tickLine={tickLine}
                  tickMargin={2}
                  padding={{ left: 0, right: 0 }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={1}
                  tick={false}
                  axisLine={axisLine}
                  tickLine={false}
                />
                <Bar dataKey="value" fill={barColor} maxBarSize={22 * u} isAnimationActive={false}>
                  <LabelList dataKey="value" content={(props) => <AgroAltBarLabel {...props} />} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        {source ? <footer className="agro__source"><TextSwap text={source} /></footer> : null}
      </div>
    </BlockShell>
  )
}

export type RailsAltProps = {
  title?: string
  lead?: string
  body?: string
  width?: number
  height?: number
}

function railsLines(text: string | undefined) {
  return (text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function fitRailsFont(panel: HTMLElement) {
  const boxH = panel.clientHeight
  const boxW = panel.clientWidth
  if (boxH < 16 || boxW < 16) return
  const cs = getComputedStyle(panel)
  const innerH =
    boxH - (parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0)
  const cols = panel.querySelectorAll<HTMLElement>('.rails-alt__items')
  const min = 9
  const max = Math.min(28, Math.round(innerH * 0.2))
  const overflows = () => {
    if (panel.scrollHeight > boxH + 1 || panel.scrollWidth > boxW + 1) return true
    for (const col of cols) {
      if (col.scrollHeight > innerH + 1) return true
    }
    return false
  }
  const apply = (px: number) => {
    panel.style.setProperty('--rails-fs', `${px}px`)
  }
  apply(min)
  if (overflows()) return
  let lo = min
  let hi = max
  for (let i = 0; i < 14; i++) {
    const mid = Math.round(((lo + hi) / 2) * 10) / 10
    apply(mid)
    if (overflows()) hi = mid - 0.1
    else lo = mid
  }
  apply(Math.max(min, Math.round(lo * 0.9 * 10) / 10))
}

export function RailsAltBlock({
  title,
  lead,
  body,
  pieces,
  width = 0,
  height = 0,
}: RailsAltProps & { nativeW?: number; nativeH?: number; pieces?: FracBox[] }) {
  const cols = (pieces?.filter((p) => p.role === 'col').map((p) => railsLines(p.text)) ?? []).filter(
    (c) => c.length,
  )
  const fallback = [railsLines(lead), railsLines(body)].filter((c) => c.length)
  const columns = cols.length ? cols : fallback
  const columnsKey = columns.map((c) => c.join('\n')).join('|')
  const panelRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    const run = () => fitRailsFont(panel)
    run()
    const ro = new ResizeObserver(run)
    ro.observe(panel)
    const t = window.setTimeout(run, 220)
    return () => {
      ro.disconnect()
      window.clearTimeout(t)
    }
  }, [columnsKey, width, height])

  return (
    <div
      className="rails-alt rails-alt--flow"
      style={{ width: width || '100%', height: height || '100%', maxWidth: '100%', maxHeight: '100%' }}
    >
      {title ? (
        <h3 className="alt__title">
          <TextSwap text={title} />
        </h3>
      ) : null}
      <div ref={panelRef} className="rails-alt__panel rails-alt__cols">
        {columns.map((lines, i) => (
          <ul key={i} className="rails-alt__items">
            {lines.map((line, li) => (
              <li key={li}>
                <TextSwap text={line} className="rails-alt__line" />
              </li>
            ))}
          </ul>
        ))}
      </div>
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
  width = 0,
  height = 0,
}: TopComAltProps) {
  const lines = railsLines(text)
  return (
    <div className="topcom-alt topcom-alt--flow" style={{ width, height }}>
      {title ? (
        <h3 className="alt__title topcom-alt__title">
          <TextSwap text={title} />
        </h3>
      ) : null}
      <div className="topcom-alt__body">
        <div className="topcom-alt__kpi">
          {share ? (
            <div className="topcom-alt__share">
              <TextSwap text={share} />
            </div>
          ) : null}
          {info ? (
            <p className="topcom-alt__info">
              <TextSwap text={info} />
            </p>
          ) : null}
          {rank ? (
            <div className="topcom-alt__rank">
              <b>
                <TextSwap text={rank} />
              </b>
              {placeLabel ? <span><TextSwap text={placeLabel} /></span> : null}
            </div>
          ) : null}
        </div>
        {lines.length ? (
          <ul className="topcom-alt__items">
            {lines.map((line, i) => (
              <li key={i}>
                <TextSwap text={line} />
              </li>
            ))}
          </ul>
        ) : null}
        {source ? (
          <footer className="alt__source topcom-alt__src">
            <TextSwap text={source} />
          </footer>
        ) : null}
      </div>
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
  color?: string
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
  vert?: string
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

function isThinEconCell(cell: EconCell) {
  if (!cell.text || cell.h <= 0) return false
  if (cell.vert === 'vert270') return true
  if (cell.text.includes('\n')) return false
  return cell.w / cell.h < 0.13
}

export function StrEconBlock({
  title,
  subtitle,
  sector,
  source,
  sectorBox,
  cells,
  width = 0,
  height = 0,
}: StrEconProps) {
  const list = cells ?? []
  if (!list.length) {
    return (
      <div className="str-econ" style={{ width, height }}>
        {title ? <h3 className="alt__title"><TextSwap text={title} /></h3> : null}
        {subtitle ? <p className="alt__info"><TextSwap text={subtitle} /></p> : null}
        {sector ? <p className="str-econ__sector"><TextSwap text={sector} /></p> : null}
        {source ? <footer className="alt__source"><TextSwap text={source} /></footer> : null}
      </div>
    )
  }
  const mapTop = Math.min(...list.map((c) => c.y))
  const mapBot = Math.max(...list.map((c) => c.y + c.h))
  const span = Math.max(mapBot - mapTop, 0.01)
  const sectorColor = sectorBox?.color ?? '#80B5DC'
  return (
    <div className="str-econ str-econ--flow" style={{ width, height }}>
      {title ? <h3 className="str-econ__title"><TextSwap text={title} /></h3> : null}
      {subtitle ? <p className="str-econ__sub"><TextSwap text={subtitle} /></p> : null}
      {sector ? (
        <p className="str-econ__sector" style={{ color: sectorColor }}>
          <TextSwap text={sector} />
        </p>
      ) : null}
      <div className="str-econ__map">
        {list.map((cell, i) => {
          const vert = isThinEconCell(cell)
          const narrow = !vert && cell.w < 0.12
          const fontPx = ((cell.sizePt ?? 4.93) * PPI) / 72
          return (
            <div
              key={i}
              className={`treemap-cell treemap-cell--econ${vert ? ' is-vert' : ''}${narrow ? ' is-narrow' : ''}`}
              style={{
                position: 'absolute',
                left: `${cell.x * 100}%`,
                top: `${((cell.y - mapTop) / span) * 100}%`,
                width: `${cell.w * 100}%`,
                height: `${(cell.h / span) * 100}%`,
                background: cell.fill ?? '#112C3F',
                color: cell.color ?? '#fff',
                fontSize: `calc(${fontPx}px * var(--u, 1))`,
              }}
            >
              {vert ? (
                <span className="treemap-cell__spine">
                  <TextSwap text={cell.text ?? ''} />
                </span>
              ) : (
                <TextSwap text={cell.text ?? ''} />
              )}
            </div>
          )
        })}
      </div>
      {source ? <footer className="str-econ__src"><TextSwap text={source} /></footer> : null}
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

function TruckIcon() {
  return (
    <svg className="ports-alt__truck" viewBox="0 0 36 22" aria-hidden>
      <rect x="1.2" y="2" width="18.4" height="11.6" rx="1.1" fill="currentColor" />
      <path fill="currentColor" d="M20.4 7.1h6.8l5.2 5.1v1.4H20.4V7.1z" />
      <circle cx="8.2" cy="16.6" r="3.05" fill="currentColor" />
      <circle cx="8.2" cy="16.6" r="1.15" fill="#fff" />
      <circle cx="26.4" cy="16.6" r="3.05" fill="currentColor" />
      <circle cx="26.4" cy="16.6" r="1.15" fill="#fff" />
    </svg>
  )
}

function corridorLine(text: string) {
  return text
    .replace(/→\s+/g, '→ ')
    .replace(/\([^)]+\)/g, (m) => m.replace(/-/g, '\u2011').replace(/ /g, '\u00a0'))
}

export function PortsAltBlock({
  title,
  subtitle,
  pieces,
  width = 0,
  height = 0,
}: PortsAltProps) {
  const list = pieces ?? []
  const heading = list.find((p) => p.role === 'heading')?.text ?? title
  const landlocked = list.find((p) => p.role === 'title')?.text ?? subtitle
  const captions = list.filter((p) => p.role === 'caption')
  const mainLines = list.filter((p) => p.role === 'main').map((p) => p.text ?? '')
  const altLines = list.filter((p) => p.role === 'alt').map((p) => p.text ?? '')
  const comment = list.find((p) => p.role === 'comment')?.text
  const cols = [
    { cap: captions[0]?.text, lines: mainLines },
    { cap: captions[1]?.text, lines: altLines },
  ].filter((c) => c.cap || c.lines.length)
  return (
    <div className="ports-alt ports-alt--flow" style={{ width, height }}>
      {heading ? (
        <h3 className="alt__title ports-alt__heading">
          <TextSwap text={heading} />
        </h3>
      ) : null}
      {landlocked ? (
        <p className="ports-alt__landlocked">
          <TextSwap text={landlocked} />
        </p>
      ) : null}
      {cols.length ? (
        <div className="ports-alt__cols">
          {cols.map((col, i) => (
            <div key={i} className="ports-alt__col">
              {col.cap ? (
                <p className="ports-alt__cap">
                  <TextSwap text={col.cap} />
                </p>
              ) : null}
              <ul className="ports-alt__list">
                {col.lines.map((line, li) => (
                  <li key={li} className="ports-alt__item">
                    <TruckIcon />
                    <TextSwap text={corridorLine(line)} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ) : null}
      {comment ? (
        <p className="ports-alt__comment">
          <TextSwap text={comment} />
        </p>
      ) : null}
    </div>
  )
}

export type IslandsRow = { name?: string; share?: string }

export type IslandsProps = {
  title?: string
  subtitle?: string
  colName?: string
  colShare?: string
  rows?: IslandsRow[]
  body?: string
  width?: number
  height?: number
}

export function IslandsBlock({
  title,
  subtitle,
  colName = 'Остров',
  colShare = '% населения',
  rows = [],
  body,
  width,
  height,
}: IslandsProps) {
  return (
    <div className="isl" style={{ width, height }}>
      {title ? (
        <h3 className="isl__title">
          <TextSwap text={title} />
        </h3>
      ) : null}
      <div className="isl__grid">
        <div className="isl__left">
          {subtitle ? (
            <p className="isl__sub">
              <TextSwap text={subtitle} />
            </p>
          ) : null}
          <table className="isl__table">
          <thead>
            <tr>
              <th>
                <TextSwap text={colName} />
              </th>
              <th>
                <TextSwap text={colShare} />
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td>
                  <TextSwap text={r.name ?? ''} />
                </td>
                <td>{r.share ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        {body ? (
          <p className="isl__body">
            <TextSwap text={body} />
          </p>
        ) : null}
      </div>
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
