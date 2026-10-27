import { useEffect, useMemo, useRef, useState, type CSSProperties, type TransitionEvent } from 'react'
import { EmbedProvider } from '../embed/EmbedContext'
import { CHART_ANIM_MS, MOTION_BLOCK_RISE, MOTION_DASH_EXIT } from '../motion/enabled'
import { SlideMotionContext } from '../motion/SlideMotionContext'
import { readMs } from '../motion/timing'
import { TextSwap } from '../motion/TextSwap'
import { BLOCK_DESIGN, TITLE_REF_H, TITLE_REF_W, blockFit } from './blockDesign'
import { BlockScaleProvider } from './blockScale'
import { BlockView } from './BlockView'
import {
  catalogName,
  THEME_THUMB,
  type CatalogCountry,
} from './countryCatalog'
import { deck, themeTitle, type Country, type DeckBlock, type Lang } from './types'
import { UI } from './ui'

function reduceMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function dashExitMs() {
  if (typeof window === 'undefined') return 280
  return readMs(getComputedStyle(document.documentElement).getPropertyValue('--dash-exit-dur'), 280)
}

/** Dirs tile slide-out: delays + duration (must finish before country swap). */
const DIRS_EXIT_MS = 60 + 3 * 80 + 650

const PPI = deck.slide.ppi
/** Горизонтальные разделители как в мокапе. */
const SEPY = [128, 403, 677, 952]
const SEP_LEFT = 40
const SEP_WIDTH = 1410
const LANE_PAD_Y = 12
const LANE_PAD_BOTTOM = 6
const LANE_PAD_X = 16
const CELL_GAP = 40
const MAP_CHART_GAP = 24
/** Full-grid: 3 колонки, широкие блоки на 2, digit на всю строку. */
const GRID_COLS = 3
const SPAN2_TYPES = new Set(['energy', 'tourism'])
const SPAN2_IN = 4.8
/** Один блок шире двух колонок (digit ~10″) занимает всю строку. */
const SPAN3_IN = 7.2
/** Только эти блоки тянем на высоту ячейки — KPI (edu/health) не трогаем. */
const STRETCH_CHARTS = new Set(['food', 'water', 'agro', 'tourism', 'food-alt', 'agro-alt'])
/** Map occupies at most this fraction of content width. */
const MAX_MAP_FRAC = 0.4
/** Cluster blocks into the same row when Y is within this (inches). */
const ROW_Y_TOL = 0.4

type Band = { top: number; height: number }

const BANDS: Band[] = SEPY.slice(0, -1).map((y, i) => ({
  top: y,
  height: SEPY[i + 1]! - y,
}))

function IconRight() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

/** Right column — stays mounted across country swaps; only tiles TextSwap. */
export function DirsColumn({
  catalog,
  lang,
  onTheme,
  disabled = false,
  enter = false,
  exitOut = false,
  hold = false,
}: {
  catalog: CatalogCountry
  lang: Lang
  onTheme: (theme: string) => void
  disabled?: boolean
  /** Slide-in tiles once when opening from home. */
  enter?: boolean
  /** Fade out with dash-exit only when leaving to home. */
  exitOut?: boolean
  /** Instant hide between exit and enter (no reverse flash). */
  hold?: boolean
}) {
  const ui = UI[lang]
  const themes = catalog.themes
    .map((id) => deck.themes.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))

  return (
    <aside
      className={`ra-dirs${enter ? ' is-enter' : ''}${exitOut ? ' is-dir-exit' : ''}${hold ? ' is-hold' : ''}`}
    >
      <div className="ra-dirhead">
        <div className="ra-dirlabel"><TextSwap text={ui.dirs} /></div>
        <div className="ra-dirhint"><TextSwap text={ui.dirsHint} /></div>
      </div>
      {BANDS.map((band, k) => {
        const theme = themes[k]
        if (!theme) return null
        return (
          <div
            key={k}
            className="ra-dir-slot"
            style={{ top: band.top, height: band.height }}
          >
            <button
              type="button"
              className="ra-dir"
              style={
                enter
                  ? { animationDelay: `${180 + k * 90}ms` }
                  : exitOut
                    ? { animationDelay: `${40 + k * 80}ms` }
                    : undefined
              }
              disabled={disabled}
              onClick={() => onTheme(theme.id)}
            >
              <span className="ra-dimg">
                <img
                  key={theme.id}
                  className="ra-dimg__swap"
                  src={THEME_THUMB[theme.id] ?? ''}
                  alt=""
                />
              </span>
              <span className="ra-dtxt">
                <span className="ra-dlab">
                  <span className="ra-dnum">0{k + 1}</span>
                  <span className="ra-dtitle">
                    <TextSwap text={themeTitle(theme, lang)} />
                  </span>
                </span>
                <span className="ra-darr">
                  <IconRight />
                </span>
              </span>
            </button>
          </div>
        )
      })}
      {!catalog.hasDeck ? <p className="ra-dirnone"><TextSwap text={ui.soonDirs} /></p> : null}
      <img className="ra-dirshard" src="/brand/corner_shards.png" alt="" aria-hidden="true" />
    </aside>
  )
}

function blockColSpan(block: DeckBlock): 1 | 2 {
  if (SPAN2_TYPES.has(block.type) || block.w >= SPAN2_IN) return 2
  return 1
}

function rowColSpans(blocks: DeckBlock[]): number[] {
  if (blocks.length === 1 && blocks[0]!.w >= SPAN3_IN) return [3]
  const spans = blocks.map(blockColSpan)
  const sum = spans.reduce((a, b) => a + b, 0)
  if (sum <= GRID_COLS) return spans
  if (blocks.length >= 3) return blocks.map(() => 1)
  if (blocks.length === 2) {
    const wide = spans[0] === 2 ? 0 : 1
    return wide === 0 ? [2, 1] : [1, 2]
  }
  return [1]
}

function spanWidths(spans: number[], innerW: number): number[] {
  const unit = (innerW - CELL_GAP * (GRID_COLS - 1)) / GRID_COLS
  return spans.map((s) => Math.floor(s * unit + (s - 1) * CELL_GAP))
}

function clusterRows(blocks: DeckBlock[]): DeckBlock[][] {
  const sorted = [...blocks].sort((a, b) => a.y - b.y || a.x - b.x)
  const rows: DeckBlock[][] = []
  for (const b of sorted) {
    const row = rows[rows.length - 1]
    if (!row) {
      rows.push([b])
      continue
    }
    const rowY = Math.min(...row.map((x) => x.y))
    if (Math.abs(b.y - rowY) <= ROW_Y_TOL) row.push(b)
    else rows.push([b])
  }
  for (const row of rows) row.sort((a, b) => a.x - b.x)
  return rows
}

/** Assign content rows to SEPY bands (top-aligned when fewer rows). */
function rowsToBands(rows: DeckBlock[][]): (DeckBlock[] | null)[] {
  const out: (DeckBlock[] | null)[] = BANDS.map(() => null)
  const n = Math.min(rows.length, BANDS.length)
  for (let i = 0; i < n; i++) out[i] = rows[i]!
  return out
}

function FittedBlock({
  block,
  lang,
  boxW,
  boxH,
  rise,
  riseI,
  underSection,
  commentK = 1,
}: {
  block: DeckBlock
  lang: Lang
  boxW: number
  boxH: number
  rise: string
  riseI: number
  underSection?: boolean
  /** Доля к 166×258, чтобы плашки food/water совпали после разного fit-scale. */
  commentK?: number
}) {
  const stretch = STRETCH_CHARTS.has(block.type)
  // digit уже вписан в полосу (padding ленты); --u от полной ячейки, иначе холст не доходит до краёв.
  const fitH = stretch || block.type === 'digit' ? boxH : Math.max(80, boxH - LANE_PAD_Y)
  const { scale: fit } = blockFit(block.type, boxW, fitH, {
    w: block.w,
    h: block.h,
  })
  // Ячейка сетки — и есть размер блока (1 или 2 колонки). --u только для кегля.
  const visualW = Math.max(1, Math.round(boxW))
  const visualH = Math.max(1, Math.round(boxH))
  const fitStyle = {
    width: '100%',
    height: '100%',
    ['--u' as string]: String(fit),
    ['--comment-k' as string]: commentK,
  }
  return (
    <div
      className={`stage-block${rise}`}
      style={{
        position: 'relative',
        left: 'auto',
        top: 'auto',
        width: '100%',
        height: '100%',
        zIndex: block.type === 'treemap-cell' ? 2 : 1,
        ['--block-rise-i' as string]: riseI,
      }}
    >
      <div className="stage-block__fit" style={fitStyle}>
        <BlockScaleProvider scale={fit}>
          <BlockView
            block={block}
            lang={lang}
            width={visualW}
            height={visualH}
            underSection={Boolean(underSection)}
          />
        </BlockScaleProvider>
      </div>
    </div>
  )
}

function naturalBlockH(type: string, boxW: number, pptH: number): number {
  const design = BLOCK_DESIGN[type]
  if (!design) return pptH * PPI
  return design.h * (boxW / design.w)
}

function LaneRow({
  band,
  blocks,
  lang,
  rise,
  riseStart,
  width,
  left,
  useGrid,
}: {
  band: Band
  blocks: DeckBlock[]
  lang: Lang
  rise: string
  riseStart: number
  width: number
  left: number
  useGrid: boolean
}) {
  const maxH = Math.max(band.height - LANE_PAD_Y - LANE_PAD_BOTTOM, 80)
  const innerW = Math.max(width - LANE_PAD_X * 2, 100)
  const spans = useGrid ? rowColSpans(blocks) : blocks.map(() => 1)
  const mid2 =
    useGrid &&
    blocks.length === 3 &&
    blocks.some((b) => b.type === 'food-alt')
  const widths = useGrid
    ? mid2
      ? (() => {
          const rest = innerW - CELL_GAP * 2
          const u = rest / 13
          return [Math.floor(u * 4), Math.floor(u * 5), Math.floor(u * 4)]
        })()
      : spanWidths(spans, innerW)
    : (() => {
        const colGap = CELL_GAP * Math.max(0, blocks.length - 1)
        const usableW = Math.max(innerW - colGap, 100)
        const sumW = blocks.reduce((a, b) => a + b.w, 0) || 1
        return blocks.map((b) => Math.floor((usableW * b.w) / sumW))
      })()
  const naturalH = Math.max(
    ...blocks.map((b, i) => naturalBlockH(b.type, widths[i]!, b.h)),
    80,
  )
  const rowH = useGrid ? maxH : Math.min(Math.round(naturalH), maxH)
  const unitW = (innerW - CELL_GAP * (GRID_COLS - 1)) / GRID_COLS
  const titleU = Math.min(unitW / TITLE_REF_W, rowH / TITLE_REF_H) || 1
  const underSection = blocks.some(
    (b) => (b.type === 'food' || b.type === 'food-alt') && Boolean(b.props.sectionTitle),
  )
  const fits = blocks.map((block, i) =>
    blockFit(block.type, widths[i]!, rowH, { w: block.w, h: block.h }),
  )
  const foodI = blocks.findIndex((b) => b.type === 'food')
  const waterI = blocks.findIndex((b) => b.type === 'water')
  const commentK = blocks.map(() => 1)
  if (foodI >= 0 && waterI >= 0) {
    const sf = fits[foodI]!.scale
    const sw = fits[waterI]!.scale
    const s = Math.min(sf, sw)
    if (sf > 0) commentK[foodI] = s / sf
    if (sw > 0) commentK[waterI] = s / sw
  }
  return (
    <div
      className="ra-lane"
      style={{
        left,
        top: band.top,
        width,
        height: band.height,
        ['--title-u' as string]: String(titleU),
      }}
    >
      <div
        className={`ra-lane__row${useGrid ? ' ra-lane__row--grid' : ''}${mid2 ? ' ra-lane__row--mid2' : ''}`}
        style={{
          gap: CELL_GAP,
          height: rowH,
          ...(mid2
            ? { gridTemplateColumns: widths.map((w) => `${Math.max(1, w)}px`).join(' ') }
            : {}),
        }}
      >
        {blocks.map((block, ci) => {
          const boxW = widths[ci]!
          const span = mid2 ? 1 : (spans[ci] ?? 1)
          return (
            <div
              key={`${block.type}-${block.x}-${block.y}`}
              className={`ra-lane__cell${useGrid && span === 3 ? ' ra-lane__cell--span3' : useGrid && span === 2 ? ' ra-lane__cell--span2' : ''}`}
              style={useGrid ? undefined : { width: boxW, height: rowH }}
            >
              <FittedBlock
                block={block}
                lang={lang}
                boxW={boxW}
                boxH={rowH}
                rise={rise}
                riseI={riseStart + ci}
                underSection={underSection && block.type === 'water'}
                commentK={commentK[ci]}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function CountrySlide({
  catalog,
  country,
  lang,
  playEntrance = true,
  onEntranceDone,
  exiting = false,
  onExitDone,
}: {
  catalog: CatalogCountry
  country: Country | null
  lang: Lang
  /** Themes open from DirsColumn (sibling); kept for call-site API. */
  onTheme: (theme: string) => void
  playEntrance?: boolean
  onEntranceDone?: () => void
  exiting?: boolean
  onExitDone?: () => void
}) {
  const exitDoneRef = useRef(false)
  const [motionPlay, setMotionPlay] = useState(playEntrance)
  const [revealed, setRevealed] = useState(!MOTION_BLOCK_RISE || !playEntrance)
  const [revealAt, setRevealAt] = useState<number | null>(
    !MOTION_BLOCK_RISE || !playEntrance ? () => performance.now() - 10_000 : null,
  )

  const mapBlock = useMemo(
    () => country?.blocks.find((b) => b.type === 'map') ?? null,
    [country],
  )
  const isMapPage = Boolean(mapBlock)

  const contentRows = useMemo(() => {
    if (!country) return []
    const charts = isMapPage
      ? country.blocks.filter((b) => b.type !== 'map')
      : country.blocks.filter((b) => b.type !== 'treemap-cell')
    const cells = isMapPage
      ? []
      : country.blocks.filter((b) => b.type === 'treemap-cell')
    // treemap cells stay with their parent row via y-cluster on full set for non-map
    const source = isMapPage ? charts : [...charts, ...cells]
    return clusterRows(source)
  }, [country, isMapPage])

  const bandRows = useMemo(() => rowsToBands(contentRows), [contentRows])

  const rise = MOTION_BLOCK_RISE && motionPlay && !exiting && country ? ' t-block-rise' : ''
  const dashExit = MOTION_DASH_EXIT ? ' t-dash-exit' : ''
  const ui = UI[lang]

  /** max --block-rise-i: карта=2, контент с 3; без «фиктивных» dir. */
  const riseMaxI = useMemo(() => {
    const n = contentRows.reduce((acc, r) => acc + r.length, 0)
    if (isMapPage) return 2 + n
    return n ? 2 + n : 2
  }, [contentRows, isMapPage])

  /** После всплытия всех блоков — старт графиков и полосок. */
  const riseDoneMs = useMemo(() => 480 + riseMaxI * 70, [riseMaxI])

  // Map geometry: span SEPY content height, width capped
  const mapLayout = useMemo(() => {
    if (!mapBlock) return null
    const contentTop = SEPY[0]!
    const contentH = SEPY[SEPY.length - 1]! - contentTop
    const mapNativeW = mapBlock.w * PPI
    const mapNativeH = mapBlock.h * PPI
    const maxMapW = SEP_WIDTH * MAX_MAP_FRAC
    const scale = Math.min(maxMapW / mapNativeW, contentH / mapNativeH)
    const dispW = mapNativeW * scale
    const dispH = mapNativeH * scale
    return {
      block: mapBlock,
      nativeW: mapNativeW,
      nativeH: mapNativeH,
      scale,
      dispW,
      dispH,
      // vertically center map in full content span
      top: contentTop + (contentH - dispH) / 2,
      left: SEP_LEFT,
    }
  }, [mapBlock])

  const chartsLeft = mapLayout
    ? mapLayout.left + mapLayout.dispW + MAP_CHART_GAP
    : SEP_LEFT
  const chartsWidth = mapLayout
    ? SEP_LEFT + SEP_WIDTH - chartsLeft
    : SEP_WIDTH

  // После входа — сразу гасим motionPlay, чтобы обновления/remount не крутили pop-in и grow.
  useEffect(() => {
    if (!playEntrance) setMotionPlay(false)
  }, [playEntrance])

  useEffect(() => {
    if (!country || !MOTION_BLOCK_RISE || !playEntrance) {
      setMotionPlay(false)
      setRevealAt(performance.now() - 10_000)
      setRevealed(true)
      return
    }
    setMotionPlay(true)
    setRevealed(false)
    setRevealAt(null)
    let raf2 = 0
    let doneTimer = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setRevealAt(performance.now())
        setRevealed(true)
        doneTimer = window.setTimeout(() => {
          setMotionPlay(false)
          onEntranceDone?.()
        }, riseDoneMs + CHART_ANIM_MS + 500 + 160)
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      window.clearTimeout(doneTimer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog.id])

  useEffect(() => {
    if (!exiting) {
      exitDoneRef.current = false
      return
    }
    if (!MOTION_DASH_EXIT || reduceMotion()) {
      onExitDone?.()
      return
    }
    // Wait for stage fade AND dirs slide-out (dirs is slower / smoother)
    const wait = Math.max(dashExitMs(), DIRS_EXIT_MS) + 40
    const fallback = window.setTimeout(() => {
      if (exitDoneRef.current) return
      exitDoneRef.current = true
      onExitDone?.()
    }, wait)
    return () => window.clearTimeout(fallback)
  }, [exiting, onExitDone])

  function onSizerTransitionEnd(e: TransitionEvent<HTMLDivElement>) {
    // Stage may finish before dirs — don't swap early
    if (!exiting || exitDoneRef.current) return
    if (e.target !== e.currentTarget) return
    if (e.propertyName !== 'opacity') return
    if (DIRS_EXIT_MS > dashExitMs()) return
    exitDoneRef.current = true
    onExitDone?.()
  }

  const stageVars = {
    ['--block-rise-max-i' as string]: riseMaxI,
  } satisfies CSSProperties

  let riseCounter = 3

  return (
    <SlideMotionContext.Provider value={motionPlay}>
      <div
        className={`ra-stage stage-wrap${exiting ? ' is-exiting' : ''}${dashExit ? ` stage-sizer${dashExit}` : ''}`}
        data-country={catalog.id}
        onTransitionEnd={onSizerTransitionEnd}
      >
        {country ? (
          <>
            <div className="ra-ctitle">
              <img src={catalog.flag} alt="" />
              <h1>
                <TextSwap text={catalogName(catalog, lang)} />
              </h1>
            </div>

            {SEPY.map((y, i) => (
              <div
                key={y}
                className="ra-sep"
                style={{
                  left: SEP_LEFT,
                  top: y - 1,
                  width: SEP_WIDTH,
                  /* вместе с всплытием блоков (stagger как --block-rise) */
                  animationDelay: playEntrance ? `${40 + i * 70}ms` : '0ms',
                }}
                aria-hidden="true"
              />
            ))}

            <div
              className={`ra-lanes${revealed ? ' is-revealed' : ''}${isMapPage ? ' ra-lanes--map' : ''}`}
              data-reveal-at={revealAt ?? undefined}
              style={stageVars}
            >
              <EmbedProvider>
                {mapLayout ? (
                  <div
                    className="ra-map-pane"
                    style={{
                      left: mapLayout.left,
                      top: mapLayout.top,
                      width: mapLayout.dispW,
                      height: mapLayout.dispH,
                    }}
                  >
                    <div
                      className={`stage-block stage-block--map${rise}`}
                      style={{
                        width: '100%',
                        height: '100%',
                        ['--block-rise-i' as string]: 2,
                      }}
                    >
                      <div
                        className="ra-map-scale"
                        style={{
                          width: mapLayout.nativeW,
                          height: mapLayout.nativeH,
                          transform: `scale(${mapLayout.scale})`,
                          transformOrigin: 'top left',
                        }}
                      >
                        <BlockView
                          block={mapLayout.block}
                          lang={lang}
                          width={Math.round(mapLayout.nativeW)}
                          height={Math.round(mapLayout.nativeH)}
                        />
                      </div>
                    </div>
                  </div>
                ) : null}

                {bandRows.map((blocks, bi) => {
                  if (!blocks || !blocks.length) return null
                  const band = BANDS[bi]!
                  const start = riseCounter
                  riseCounter += blocks.length
                  return (
                    <LaneRow
                      key={`lane-${bi}`}
                      band={band}
                      blocks={blocks}
                      lang={lang}
                      rise={rise}
                      riseStart={start}
                      width={chartsWidth}
                      left={chartsLeft}
                      useGrid={!isMapPage}
                    />
                  )
                })}
              </EmbedProvider>
            </div>
          </>
        ) : (
          <div className="ra-nodata">
            <img src={catalog.flag} alt="" />
            <h2>
              <TextSwap text={catalogName(catalog, lang)} />
            </h2>
            <p><TextSwap text={ui.soon} /></p>
          </div>
        )}
      </div>
    </SlideMotionContext.Provider>
  )
}
