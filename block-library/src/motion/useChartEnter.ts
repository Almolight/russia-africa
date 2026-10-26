import { useEffect, useRef, useState } from 'react'
import { CHART_AFTER_BLOCK_MS, CHART_ANIM_MS, MOTION_CHARTS } from './enabled'
import { useSlideMotionPlay } from './SlideMotionContext'
import { afterRevealOffset, chartEnterOffsetMs } from './timing'

/**
 * Графики стартуют после всплытия ВСЕГО слайда (не mid-rise каждого блока).
 * Повторно не запускаем (resetKey / remount после входа).
 */
export function useChartEnter(resetKey?: string | number) {
  const play = useSlideMotionPlay()
  const motion = MOTION_CHARTS && play
  const ref = useRef<HTMLDivElement>(null)
  const startedRef = useRef(false)
  /** false = вход со слайда: классы роста нельзя снимать, когда play гаснет. */
  const skipGrowRef = useRef(!(MOTION_CHARTS && play))
  const [on, setOn] = useState(!motion)

  useEffect(() => {
    if (!MOTION_CHARTS) {
      setOn(true)
      return
    }
    if (!play) {
      if (startedRef.current || skipGrowRef.current) setOn(true)
      return
    }
    if (startedRef.current) {
      setOn(true)
      return
    }
    setOn(false)
    const el = ref.current
    if (!el) {
      const id = requestAnimationFrame(() => {
        startedRef.current = true
        setOn(true)
      })
      return () => cancelAnimationFrame(id)
    }
    const offset = chartEnterOffsetMs(el) + CHART_AFTER_BLOCK_MS
    return afterRevealOffset(el, offset, () => {
      startedRef.current = true
      setOn(true)
    })
  }, [resetKey, play])

  const chartClass = skipGrowRef.current
    ? ''
    : `t-chart-grow${on ? ' is-chart-in' : ''}`
  return {
    ref,
    chartClass,
    chartOn: on,
    chartKey: skipGrowRef.current ? 'static' : on ? 'in' : 'wait',
    charts: MOTION_CHARTS,
    /** Hide series until enter — axes stay mounted with the block. */
    seriesHide: Boolean(motion && !on),
    anim: {
      isAnimationActive: Boolean(motion && on),
      animationDuration: CHART_ANIM_MS,
      animationEasing: 'ease-out' as const,
      animationBegin: 0,
    },
  }
}

/** @deprecated предпочтительнее `anim` из useChartEnter */
export function rechartsAnim() {
  return {
    isAnimationActive: MOTION_CHARTS,
    animationDuration: CHART_ANIM_MS,
    animationEasing: 'ease-out' as const,
    animationBegin: 0,
  }
}
