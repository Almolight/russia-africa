import { useEffect, useMemo, useRef, useState, type TransitionEvent } from 'react'
import { EmbedProvider } from '../embed/EmbedContext'
import { MOTION_BLOCK_RISE, MOTION_DASH_EXIT } from '../motion/enabled'
import { SlideMotionContext } from '../motion/SlideMotionContext'
import { readMs } from '../motion/timing'
import { TextSwap } from '../motion/TextSwap'
import { BlockView } from './BlockView'
import { t } from './localize'
import { deck, type Country, type Direction, type Lang } from './types'

function reduceMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function dashExitMs() {
  if (typeof window === 'undefined') return 280
  return readMs(getComputedStyle(document.documentElement).getPropertyValue('--dash-exit-dur'), 280)
}

const PPI = deck.slide.ppi
const SW = deck.slide.wIn * PPI
const SH = deck.slide.hIn * PPI
/** Отрезок разделителя на сайдбаре (дюймы, из PPT connector). */
const SIDE_RULE_INSET = 0.0905
const SIDE_RULE_W = 2.114

function bandOf(dir: Direction, rules: { y: number }[]) {
  const mid = dir.y + dir.h / 2
  let top = 0
  let bottom = deck.slide.hIn
  const ys = rules.map((r) => r.y).sort((a, b) => a - b)
  for (const y of ys) {
    if (y <= mid) top = y
    else {
      bottom = y
      break
    }
  }
  return { top, bottom }
}

export function CountrySlide({
  country,
  lang,
  onTheme,
  playEntrance = true,
  onEntranceDone,
  exiting = false,
  onExitDone,
}: {
  country: Country
  lang: Lang
  onTheme: (theme: string) => void
  /** false после первого показа — не повторять rise/charts при возврате с темы */
  playEntrance?: boolean
  onEntranceDone?: () => void
  /** Уход дашборда целиком перед сменой роута */
  exiting?: boolean
  onExitDone?: () => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const exitDoneRef = useRef(false)
  /** Замораживаем на визит страны — не гасим mid-flight при onEntranceDone */
  const [motionPlay, setMotionPlay] = useState(playEntrance)
  const [scale, setScale] = useState(0.35)
  const [revealed, setRevealed] = useState(!MOTION_BLOCK_RISE || !playEntrance)
  const [revealAt, setRevealAt] = useState<number | null>(
    !MOTION_BLOCK_RISE || !playEntrance ? () => performance.now() - 10_000 : null,
  )
  const rise = MOTION_BLOCK_RISE && motionPlay && !exiting ? ' t-block-rise' : ''
  const dashExit = MOTION_DASH_EXIT ? ' t-dash-exit' : ''

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const fit = () => {
      const rect = el.getBoundingClientRect()
      const next = Math.min((rect.width - 12) / SW, (rect.height - 12) / SH)
      setScale(next > 0 ? next : 0.35)
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    setMotionPlay(playEntrance)
    if (!MOTION_BLOCK_RISE || !playEntrance) {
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
        // после max rise (+ запас), не режем mid-flight
        doneTimer = window.setTimeout(() => onEntranceDone?.(), 420 + riseMaxI * 55 + 80)
      })
    })
    return () => {
      cancelAnimationFrame(raf1)
      cancelAnimationFrame(raf2)
      window.clearTimeout(doneTimer)
    }
    // playEntrance читаем только при смене страны (не при onEntranceDone)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [country.id])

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

  const { title, sidebar, directions, rules } = country.chrome

  const staged = useMemo(() => {
    const cells = country.blocks.filter((b) => b.type === 'treemap-cell')
    const rest = country.blocks.filter((b) => b.type !== 'treemap-cell')
    return [...rest, ...cells]
      .sort((a, b) => a.y - b.y || a.x - b.x)
      .map((block, i) => ({ block, i }))
  }, [country.blocks])

  const riseMaxI = useMemo(() => {
    const blockMax = staged.length ? 2 + (staged.length - 1) : 2
    const dirMax = country.chrome.directions.length
      ? 1.5 + (country.chrome.directions.length - 1) * 0.35
      : 1.5
    return Math.max(blockMax, dirMax, 1)
  }, [staged.length, country.chrome.directions.length])

  return (
    <SlideMotionContext.Provider value={motionPlay}>
    <div className={`stage-wrap${exiting ? ' is-exiting' : ''}`} ref={wrapRef}>
      <div
        className={`stage-sizer${dashExit}`}
        style={{ width: SW * scale, height: SH * scale }}
        onTransitionEnd={onSizerTransitionEnd}
      >
        <div
          className={`stage${revealed ? ' is-revealed' : ''}`}
          data-reveal-at={revealAt ?? undefined}
          style={{
            width: SW,
            height: SH,
            transform: `scale(${scale})`,
            ['--block-rise-max-i' as string]: riseMaxI,
          }}
        >
          <h1
            className={`stage-title${rise}`}
            style={{
              left: title.x * PPI,
              top: title.y * PPI,
              width: title.w * PPI,
              height: title.h * PPI,
              fontSize: (title.sizePt * PPI) / 72,
              ['--block-rise-i' as string]: 0,
            }}
          >
            <TextSwap text={t(title.text, lang)} />
          </h1>

          {rules.map((rule, i) => (
            <i
              key={`main-${rule.y}`}
              className={`stage-rule stage-rule--main${rise}`}
              style={{
                left: rule.x * PPI,
                top: rule.y * PPI,
                width: rule.w * PPI,
                ['--block-rise-i' as string]: 1 + i * 0.15,
              }}
            />
          ))}

          <EmbedProvider>
            {staged.map(({ block, i }) => (
              <div
                key={`${block.type}-${block.x}-${block.y}-${block.w}`}
                className={`stage-block${rise}`}
                style={{
                  left: block.x * PPI,
                  top: block.y * PPI,
                  width: Math.round(block.w * PPI),
                  height: Math.round(block.h * PPI),
                  zIndex: block.type === 'treemap-cell' ? 2 : 1,
                  ['--block-rise-i' as string]: 2 + i,
                }}
              >
                <BlockView
                  block={block}
                  lang={lang}
                  width={Math.round(block.w * PPI)}
                  height={Math.round(block.h * PPI)}
                />
              </div>
            ))}
          </EmbedProvider>

          <aside
            className={`stage-side${rise}`}
            style={{
              left: sidebar.x * PPI,
              top: Math.min(0, sidebar.y * PPI),
              width: sidebar.w * PPI,
              height: SH,
              background: sidebar.fill || '#112C3F',
              ['--block-rise-i' as string]: 1,
            }}
          >
            {/* Отрезки разделителей на сайдбаре (разрыв + ромб у стыка). */}
            {rules.map((rule) => (
              <i
                key={`side-${rule.y}`}
                className="stage-rule stage-rule--side"
                style={{
                  left: SIDE_RULE_INSET * PPI,
                  top: rule.y * PPI - Math.min(0, sidebar.y * PPI),
                  width: SIDE_RULE_W * PPI,
                }}
              />
            ))}
          </aside>

          {directions.map((dir, i) => {
            const band = bandOf(dir, rules)
            return (
              <button
                key={dir.theme + dir.y}
                type="button"
                className={`stage-dir${rise}`}
                style={{
                  left: sidebar.x * PPI,
                  top: band.top * PPI,
                  width: sidebar.w * PPI,
                  height: (band.bottom - band.top) * PPI,
                  ['--block-rise-i' as string]: 1.5 + i * 0.35,
                }}
                onClick={() => onTheme(dir.theme)}
              >
                <span
                  style={{
                    left: (dir.x - sidebar.x) * PPI,
                    top: (dir.y - band.top) * PPI,
                    width: dir.w * PPI,
                    fontSize: (dir.sizePt * PPI) / 72,
                  }}
                >
                  <TextSwap text={t(dir.text, lang)} />
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
    </SlideMotionContext.Provider>
  )
}
