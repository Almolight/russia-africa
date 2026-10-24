import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type MouseEvent,
} from 'react'
import { createPortal } from 'react-dom'
import './ZoomableBlock.css'

type Rect = { top: number; left: number; width: number; height: number }

type Props = {
  children: ReactNode
  label?: string
}

function measure(el: HTMLElement): Rect {
  const r = el.getBoundingClientRect()
  return { top: r.top, left: r.left, width: r.width, height: r.height }
}

function fitScale(w: number, h: number) {
  const pad = 32
  const maxW = window.innerWidth - pad * 2
  const maxH = window.innerHeight - pad * 2
  return Math.min(maxW / w, maxH / h, 3.5)
}

export function ZoomableBlock({ children, label = 'блок' }: Props) {
  const id = useId()
  const sourceRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState<Rect | null>(null)
  const [closing, setClosing] = useState(false)

  const openZoom = useCallback(() => {
    if (!sourceRef.current || open) return
    setFrom(measure(sourceRef.current))
    setClosing(false)
    setOpen(true)
  }, [open])

  const closeZoom = useCallback(() => {
    if (!sourceRef.current) {
      setOpen(false)
      return
    }
    setFrom(measure(sourceRef.current))
    setClosing(true)
  }, [])

  useEffect(() => {
    if (!open || !from || !stageRef.current) return
    const el = stageRef.current
    const s = fitScale(from.width, from.height)
    const toLeft = (window.innerWidth - from.width * s) / 2
    const toTop = (window.innerHeight - from.height * s) / 2

    if (!closing) {
      el.style.transition = 'none'
      el.style.top = `${from.top}px`
      el.style.left = `${from.left}px`
      el.style.width = `${from.width}px`
      el.style.height = `${from.height}px`
      el.style.transform = 'scale(1)'

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          el.style.transition =
            'top 340ms cubic-bezier(.2,.85,.2,1), left 340ms cubic-bezier(.2,.85,.2,1), transform 340ms cubic-bezier(.2,.85,.2,1)'
          el.style.top = `${toTop}px`
          el.style.left = `${toLeft}px`
          el.style.transform = `scale(${s})`
        })
      })
      return
    }

    el.style.transition =
      'top 280ms cubic-bezier(.4,0,.2,1), left 280ms cubic-bezier(.4,0,.2,1), transform 280ms cubic-bezier(.4,0,.2,1)'
    el.style.top = `${from.top}px`
    el.style.left = `${from.left}px`
    el.style.transform = 'scale(1)'

    const done = (e: TransitionEvent) => {
      if (e.propertyName !== 'transform' && e.propertyName !== 'top') return
      el.removeEventListener('transitionend', done)
      setOpen(false)
      setClosing(false)
      setFrom(null)
    }
    el.addEventListener('transitionend', done)
    return () => el.removeEventListener('transitionend', done)
  }, [open, from, closing])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeZoom()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [open, closeZoom])

  const onSourceClick = (e: MouseEvent) => {
    const t = e.target as HTMLElement
    if (t.closest('a, button, input, textarea, select')) return
    openZoom()
  }

  return (
    <>
      <div
        ref={sourceRef}
        className={`zoomable ${open ? 'zoomable--ghost' : ''}`}
        onClick={onSourceClick}
        role="button"
        tabIndex={0}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={`Открыть ${label} на весь экран`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            openZoom()
          }
        }}
      >
        {children}
      </div>

      {open && from
        ? createPortal(
            <div
              className={`zoomable-backdrop ${closing ? 'is-leaving' : 'is-open'}`}
              onClick={closeZoom}
            >
              <button
                type="button"
                className="zoomable-close"
                onClick={closeZoom}
                aria-label="Закрыть"
              >
                ×
              </button>
              <div
                id={id}
                ref={stageRef}
                className="zoomable-stage"
                role="dialog"
                aria-modal="true"
                aria-label={label}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="zoomable-content">{children}</div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  )
}
