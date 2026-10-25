import { useEffect, useMemo, useRef, useState, type CSSProperties, type TransitionEvent } from 'react'
import { EmbedProvider } from '../embed/EmbedContext'
import { MOTION_BLOCK_RISE, MOTION_DASH_EXIT } from '../motion/enabled'
import { SlideMotionContext } from '../motion/SlideMotionContext'
import { readMs } from '../motion/timing'
import { TextSwap } from '../motion/TextSwap'
import { BLOCK_DESIGN, blockFit } from './blockDesign'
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

const PPI = deck.slide.ppi
/** Горизонтальные разделители как в мокапе. */
const SEPY = [128, 403, 677, 952]
const SEP_LEFT = 40
const SEP_WIDTH = 1410
const LANE_PAD_Y = 12
const LANE_PAD_X = 8
const CELL_GAP = 14
const MAP_CHART_GAP = 24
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
  const { designW, designH, scale: fit } = blockFit(block.type, boxW, boxH, {
    w: block.w,
    h: block.h,
  })
  // Top-align so row titles (Образование | Население) share one baseline.
  const fitStyle = {
    ...(fit === 1
      ? { width: boxW, height: boxH }
      : {
          width: designW,
          height: designH,
          transform: `scale(${fit})`,
          transformOrigin: 'top left' as const,
        }),
    ['--comment-k' as string]: commentK,
  }
  return (
    <div
      className={`stage-block${rise}`}
      style={{
        position: 'relative',
        left: 'auto',
        top: 'auto',
        width: boxW,
        height: boxH,
        zIndex: block.type === 'treemap-cell' ? 2 : 1,
        ['--block-rise-i' as string]: riseI,
      }}
    >
      <div className="stage-block__fit" style={fitStyle}>
        <BlockView
          block={block}
          lang={lang}
          width={designW}
          height={designH}
          underSection={Boolean(underSection)}
        />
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
}: {
  band: Band
  blocks: DeckBlock[]
  lang: Lang
  rise: string
  riseStart: number
  width: number
  left: number
}) {
  const maxH = Math.max(band.height - LANE_PAD_Y * 2, 80)
  const innerW = Math.max(width - LANE_PAD_X * 2, 100)
  const colGap = CELL_GAP * Math.max(0, blocks.length - 1)
  const usableW = Math.max(innerW - colGap, 100)
  const sumW = blocks.reduce((a, b) => a + b.w, 0) || 1
  const widths = blocks.map((b) => Math.floor((usableW * b.w) / sumW))
  // Prefer width-driven height so blocks keep design proportions; clamp to lane.
  const naturalH = Math.max(
    ...blocks.map((b, i) => naturalBlockH(b.type, widths[i]!, b.h)),
    80,
  )
  const rowH = Math.min(Math.round(naturalH), maxH)
  const underSection = blocks.some(
    (b) => b.type === 'food' && Boolean(b.props.sectionTitle),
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
      }}
    >
      <div className="ra-lane__row" style={{ gap: CELL_GAP, height: rowH }}>
        {blocks.map((block, ci) => {
          const boxW = widths[ci]!
          return (
            <div
              key={`${block.type}-${block.x}-${block.y}`}
              className="ra-lane__cell"
              style={{ width: boxW, height: rowH }}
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
  onTheme,
  playEntrance = true,
  onEntranceDone,
  exiting = false,
  onExitDone,
}: {
  catalog: CatalogCountry
  country: Country | null
  lang: Lang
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
  const themes = catalog.themes
    .map((id) => deck.themes.find((t) => t.id === id))
    .filter(Boolean)

  const riseMaxI = useMemo(() => {
    const n = contentRows.reduce((acc, r) => acc + r.length, 0) + (isMapPage ? 1 : 0)
    const blockMax = n ? 2 + (n - 1) : 2
    const dirMax = themes.length ? 1.5 + (themes.length - 1) * 0.35 : 1.5
    return Math.max(blockMax, dirMax, 1)
  }, [contentRows, isMapPage, themes.length])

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

  useEffect(() => {
    setMotionPlay(playEntrance)
    if (!country || !MOTION_BLOCK_RISE || !playEntrance) {
      setRevealAt(performance.now() - 10_000)
      setRevealed(true)
      return
    }
    setRevealed(false)
    setRevealAt(null)
    let raf2 = 0
    let doneTimer = 0
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        setRevealAt(performance.now())
        setRevealed(true)
        doneTimer = window.setTimeout(() => onEntranceDone?.(), 420 + riseMaxI * 55 + 80)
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
    const fallback = window.setTimeout(() => {
      if (exitDoneRef.current) return
      exitDoneRef.current = true
      onExitDone?.()
    }, dashExitMs() + 40)
    return () => window.clearTimeout(fallback)
  }, [exiting, onExitDone])

  function onSizerTransitionEnd(e: TransitionEvent<HTMLDivElement>) {
    if (!exiting || exitDoneRef.current) return
    if (e.target !== e.currentTarget) return
    if (e.propertyName !== 'opacity') return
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
        className={`ra-cbody stage-wrap${exiting ? ' is-exiting' : ''}${dashExit ? ` stage-sizer${dashExit}` : ''}`}
        onTransitionEnd={onSizerTransitionEnd}
      >
        <div className="ra-stage">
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
                    animationDelay: `${120 + i * 380}ms`,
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
              <p>{ui.soon}</p>
            </div>
          )}
        </div>

        <aside className="ra-dirs">
          <div>
            <div className="ra-dirlabel">{ui.dirs}</div>
            <div className="ra-dirhint">{ui.dirsHint}</div>
          </div>
          {themes.map((theme, k) => (
            <button
              key={theme!.id}
              type="button"
              className="ra-dir"
              style={{ animationDelay: `${250 + k * 130}ms` }}
              disabled={exiting}
              onClick={() => onTheme(theme!.id)}
            >
              <span className="ra-dimg">
                <img src={THEME_THUMB[theme!.id] ?? ''} alt="" />
              </span>
              <span className="ra-dtxt">
                <span className="ra-dlab">
                  <span className="ra-dnum">0{k + 1}</span>
                  <span className="ra-dtitle">
                    <TextSwap text={themeTitle(theme!, lang)} />
                  </span>
                </span>
                <span className="ra-darr">
                  <IconRight />
                </span>
              </span>
            </button>
          ))}
          {!country ? <p className="ra-dirnone">{ui.soonDirs}</p> : null}
          <img className="ra-dirshard" src="/brand/corner_shards.png" alt="" aria-hidden="true" />
        </aside>
      </div>
    </SlideMotionContext.Provider>
  )
}
