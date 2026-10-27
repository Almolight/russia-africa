import { useEffect, useRef, useState } from 'react'
import { MOTION_CHART_NUMBERS, MOTION_NUMBER_POP, CHART_AFTER_BLOCK_MS } from './enabled'
import { useSlideMotionPlay } from './SlideMotionContext'
import {
  afterRevealOffset,
  chartEnterOffsetMs,
  chartNumberOffsetMs,
  msUntilRevealOffset,
} from './timing'

export type NumberPopInProps = {
  value: string
  className?: string
  /** доп. задержка (stagger) */
  delayMs?: number
  /** kpi — метрики блока; chart — подписи на графике (после роста) */
  kind?: 'kpi' | 'chart'
}

type MotionRoot = HTMLElement & { __popPlayed?: Set<string> }

function motionRoot(el: HTMLElement | null): MotionRoot | null {
  if (!el) return null
  return (el.closest('.ra-lanes') ?? el.closest('.stage')) as MotionRoot | null
}

function playedSet(el: HTMLElement): Set<string> {
  const root = motionRoot(el)
  if (!root) return new Set()
  if (!root.__popPlayed) root.__popPlayed = new Set()
  return root.__popPlayed
}

function popKey(kind: string, className: string | undefined, value: string, delayMs: number) {
  return `${kind}|${className ?? ''}|${value}|${delayMs}`
}

/** Number pop-in — один раз на вход на страницу; remount/обновления не перезапускают. */
export function NumberPopIn({
  value,
  className,
  delayMs = 0,
  kind = 'kpi',
}: NumberPopInProps) {
  const motionPlay = useSlideMotionPlay()
  const enabled =
    motionPlay && (kind === 'chart' ? MOTION_CHART_NUMBERS : MOTION_NUMBER_POP)
  const ref = useRef<HTMLSpanElement>(null)
  const playedRef = useRef(false)
  const key = popKey(kind, className, value, delayMs)
  const [animating, setAnimating] = useState(false)
  const [pending, setPending] = useState(enabled)
  const [refTick, setRefTick] = useState(0)

  const sawMotion = useRef(enabled)

  useEffect(() => {
    if (enabled) sawMotion.current = true
    if (!enabled) {
      setPending(false)
      return
    }

    const el = ref.current
    if (!el) {
      if (refTick > 12) {
        setPending(false)
        return
      }
      const id = requestAnimationFrame(() => setRefTick((n) => n + 1))
      return () => cancelAnimationFrame(id)
    }

    // уже сыграли в этом входе (в т.ч. после remount LabelList)
    if (playedRef.current || playedSet(el).has(key)) {
      playedRef.current = true
      setPending(false)
      setAnimating(false)
      return
    }

    const offset =
      kind === 'chart'
        ? chartEnterOffsetMs(el) + CHART_AFTER_BLOCK_MS + chartNumberOffsetMs() + delayMs
        : chartEnterOffsetMs(el) + 32 + delayMs

    const play = () => {
      playedRef.current = true
      playedSet(el).add(key)
      setPending(false)
      setAnimating(true)
    }

    // LabelList монтируется после роста — не держать opacity:0 до motionPlay=false
    if (msUntilRevealOffset(el, offset) <= 32) {
      play()
      return
    }

    setAnimating(false)
    setPending(true)

    return afterRevealOffset(el, offset, play)
    // value НЕ в deps — смена языка/формата только меняет текст, без повторного pop-in
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delayMs, kind, enabled, className, refTick])

  if (!enabled && !sawMotion.current && !playedRef.current) {
    return <span className={className}>{value}</span>
  }

  const chars = Array.from(value)
  const cls = [
    't-digit-group',
    pending ? 'is-pending' : '',
    animating ? 'is-animating' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <span ref={ref} className={cls} aria-label={value}>
      {chars.map((ch, i) => {
        const stagger =
          i === chars.length - 2 ? '1' : i === chars.length - 1 ? '2' : undefined
        const space = ch === ' ' || ch === '\u00a0' || ch === '\u202f'
        return (
          <span
            key={`${i}-${ch}`}
            className={space ? 't-digit t-digit--space' : 't-digit'}
            data-stagger={stagger}
          >
            {space ? '\u00a0' : ch}
          </span>
        )
      })}
    </span>
  )
}
