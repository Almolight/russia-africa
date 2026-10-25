import { useEffect, useRef, useState } from 'react'
import { MOTION_CHART_NUMBERS, MOTION_NUMBER_POP } from './enabled'
import { useSlideMotionPlay } from './SlideMotionContext'
import { afterRevealOffset, blockRiseOffsetMs, chartNumberOffsetMs, stageRiseDoneMs } from './timing'

export type NumberPopInProps = {
  value: string
  className?: string
  /** доп. задержка (stagger) */
  delayMs?: number
  /** kpi — метрики блока; chart — подписи на графике (после роста) */
  kind?: 'kpi' | 'chart'
}

/** Number pop-in (transitions.dev). */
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
  const [animating, setAnimating] = useState(false)
  const [pending, setPending] = useState(enabled)

  useEffect(() => {
    if (!enabled) {
      setPending(false)
      setAnimating(false)
      return
    }

    // смена языка / формата — только текст, без повторного pop-in
    if (playedRef.current) {
      setPending(false)
      setAnimating(false)
      return
    }

    const el = ref.current
    if (!el) return

    setAnimating(false)
    setPending(true)

    const play = () => {
      playedRef.current = true
      setAnimating(false)
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          void ref.current?.offsetHeight
          setPending(false)
          setAnimating(true)
        })
      })
    }

    const offset =
      kind === 'chart'
        ? stageRiseDoneMs(el) + chartNumberOffsetMs() + delayMs
        : blockRiseOffsetMs(el) + 32 + delayMs

    return afterRevealOffset(el, offset, play)
  }, [value, delayMs, kind, enabled])

  if (!enabled) {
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
        return (
          <span key={`${i}-${ch}`} className="t-digit" data-stagger={stagger}>
            {ch}
          </span>
        )
      })}
    </span>
  )
}
