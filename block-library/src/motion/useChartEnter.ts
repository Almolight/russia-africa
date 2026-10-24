import { startTransition, useEffect, useRef, useState } from 'react'
import { CHART_ANIM_MS, MOTION_CHARTS } from './enabled'
import { useSlideMotionPlay } from './SlideMotionContext'
import { afterRevealOffset, readMs, stageRiseDoneMs } from './timing'

const CHART_ENTER_STAGGER_MS = 40

/** CSS-рост баров + Recharts только после всплытия всего слайда. */
export function useChartEnter(resetKey?: string | number) {
  const play = useSlideMotionPlay()
  const motion = MOTION_CHARTS && play
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(!motion)

  useEffect(() => {
    if (!motion) {
      setOn(true)
      return
    }
    setOn(false)
    const el = ref.current
    if (!el) {
      const id = requestAnimationFrame(() => setOn(true))
      return () => cancelAnimationFrame(id)
    }
    const riseAll = stageRiseDoneMs(el)
    const block = el.closest('.stage-block') as HTMLElement | null
    const riseI = block
      ? readMs(getComputedStyle(block).getPropertyValue('--block-rise-i'), 0)
      : 0
    // лёгкий stagger mount'ов после общего rise — без удара в один кадр
    const stagger = Math.max(0, riseI - 2) * CHART_ENTER_STAGGER_MS
    return afterRevealOffset(el, riseAll + 56 + stagger, () => {
      startTransition(() => setOn(true))
    })
  }, [resetKey, motion])

  const chartClass = motion ? `t-chart-grow${on ? ' is-chart-in' : ''}` : ''
  return {
    ref,
    chartClass,
    chartOn: on,
    chartKey: motion ? (on ? 'in' : 'wait') : 'static',
    charts: MOTION_CHARTS,
    anim: {
      isAnimationActive: motion,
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
