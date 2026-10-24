import { CHART_ANIM_MS, MOTION_BLOCK_RISE } from './enabled'

export function readMs(raw: string, fallback: number) {
  const n = Number.parseFloat(raw)
  return Number.isFinite(n) ? n : fallback
}

function riseTokens() {
  const root = getComputedStyle(document.documentElement)
  return {
    riseDur: readMs(root.getPropertyValue('--block-rise-dur'), 420),
    riseStagger: readMs(root.getPropertyValue('--block-rise-stagger'), 55),
  }
}

/** Длительность всплытия конкретного блока от момента reveal. */
export function blockRiseOffsetMs(el: HTMLElement | null): number {
  if (!MOTION_BLOCK_RISE || !el) return 0
  const block = el.closest('.stage-block') as HTMLElement | null
  const { riseDur, riseStagger } = riseTokens()
  const riseI = block ? readMs(getComputedStyle(block).getPropertyValue('--block-rise-i'), 0) : 0
  return riseI * riseStagger + riseDur
}

/**
 * Когда заканчивается всплытие ВСЕГО слайда (max --block-rise-i).
 * Нужно, чтобы тяжёлый mount графиков не бил по mid-flight rise.
 */
export function stageRiseDoneMs(el: HTMLElement | null): number {
  if (!MOTION_BLOCK_RISE || !el) return 0
  const stage = el.closest('.stage') as HTMLElement | null
  const { riseDur, riseStagger } = riseTokens()
  if (!stage) return riseDur

  const fromVar = readMs(stage.style.getPropertyValue('--block-rise-max-i'), NaN)
  if (Number.isFinite(fromVar)) {
    return fromVar * riseStagger + riseDur
  }

  let maxI = 0
  stage.querySelectorAll<HTMLElement>('[style*="--block-rise-i"]').forEach((node) => {
    const i = readMs(getComputedStyle(node).getPropertyValue('--block-rise-i'), 0)
    if (i > maxI) maxI = i
  })
  return maxI * riseStagger + riseDur
}

export function chartGrowMs(): number {
  if (typeof document === 'undefined') return CHART_ANIM_MS
  const root = getComputedStyle(document.documentElement)
  const fromCss = readMs(root.getPropertyValue('--chart-grow-dur'), CHART_ANIM_MS)
  return Math.max(fromCss, CHART_ANIM_MS)
}

/** Рост графика + запас на CSS stagger баров, после чего можно подписи. */
export function chartDoneOffsetMs(): number {
  if (typeof document === 'undefined') return CHART_ANIM_MS + 280
  const root = getComputedStyle(document.documentElement)
  const stagger = readMs(root.getPropertyValue('--chart-grow-stagger'), 50)
  return chartGrowMs() + stagger * 6 + 40
}

/** Сколько ждать от now до (revealAt + offset). */
export function msUntilRevealOffset(el: HTMLElement, offsetFromReveal: number): number {
  const stage = el.closest('.stage') as HTMLElement | null
  const revealAt = stage ? Number(stage.dataset.revealAt) : NaN
  if (Number.isFinite(revealAt)) {
    return Math.max(0, revealAt + offsetFromReveal - performance.now())
  }
  return Math.max(0, offsetFromReveal)
}

/**
 * Вызвать play, когда наступит revealAt + offsetFromReveal.
 * Если reveal ещё не был — ждём class/data на .stage.
 */
export function afterRevealOffset(
  el: HTMLElement,
  offsetFromReveal: number,
  play: () => void,
): () => void {
  const stage = el.closest('.stage') as HTMLElement | null

  const arm = () => {
    const id = window.setTimeout(play, msUntilRevealOffset(el, offsetFromReveal) + 16)
    return () => clearTimeout(id)
  }

  if (!stage || !MOTION_BLOCK_RISE) {
    const id = window.setTimeout(play, Math.max(32, offsetFromReveal))
    return () => clearTimeout(id)
  }

  if (stage.dataset.revealAt || stage.classList.contains('is-revealed')) {
    return arm()
  }

  let cancel = () => {}
  const obs = new MutationObserver(() => {
    if (!stage.classList.contains('is-revealed') && !stage.dataset.revealAt) return
    obs.disconnect()
    cancel = arm()
  })
  obs.observe(stage, { attributes: true, attributeFilter: ['class', 'data-reveal-at'] })
  return () => {
    obs.disconnect()
    cancel()
  }
}
