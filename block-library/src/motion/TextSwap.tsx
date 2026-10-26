import { useEffect, useRef, useState, type ElementType } from 'react'
import { MOTION_TEXT_SWAP } from './enabled'
import './text-swap.css'

function swapDurMs() {
  if (typeof window === 'undefined') return 150
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--text-swap-dur').trim()
  if (raw.endsWith('ms')) return Number.parseFloat(raw) || 150
  if (raw.endsWith('s')) return (Number.parseFloat(raw) || 0.15) * 1000
  return 150
}

function reduceMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export type TextSwapProps = {
  text: string | null | undefined
  className?: string
  as?: ElementType
}

/** Смена строки с анимацией text-swap (только текст, не графики / не страница). */
export function TextSwap({ text, className, as: Tag = 'span' }: TextSwapProps) {
  const next = text ?? ''
  const ref = useRef<HTMLElement>(null)
  const [shown, setShown] = useState(next)
  const shownRef = useRef(next)

  useEffect(() => {
    if (next === shownRef.current) return
    const el = ref.current
    if (!MOTION_TEXT_SWAP || !el || reduceMotion()) {
      shownRef.current = next
      setShown(next)
      return
    }

    let enterRaf = 0
    el.classList.add('is-exit')
    const t = window.setTimeout(() => {
      shownRef.current = next
      setShown(next)
      el.classList.remove('is-exit')
      el.classList.add('is-enter-start')
      // force reflow so enter transition runs from is-enter-start
      void el.offsetHeight
      enterRaf = requestAnimationFrame(() => {
        el.classList.remove('is-enter-start')
      })
    }, swapDurMs())

    return () => {
      window.clearTimeout(t)
      cancelAnimationFrame(enterRaf)
      el.classList.remove('is-exit', 'is-enter-start')
    }
  }, [next])

  if (!next) return null

  return (
    <Tag ref={ref} className={['t-text-swap', className].filter(Boolean).join(' ')}>
      {shown}
    </Tag>
  )
}
