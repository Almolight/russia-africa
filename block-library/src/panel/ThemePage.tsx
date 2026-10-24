import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type TransitionEvent,
} from 'react'
import { flagSrc } from './flags'
import { countryName, deck, themeTitle, type Country, type Lang } from './types'
import { THEME_PAGE_SRC, THEME_SLIDE } from './themePages'
import { UI } from './ui'

const SW = THEME_SLIDE.wIn * THEME_SLIDE.ppi
const SH = THEME_SLIDE.hIn * THEME_SLIDE.ppi

export type ThemePageHandle = {
  /** Уехать за край, затем onClose(href) */
  close: (href: string) => void
}

export const ThemePage = forwardRef<
  ThemePageHandle,
  {
    country: Country
    themeId: string
    lang: Lang
    onClose: (href: string) => void
  }
>(function ThemePage({ country, themeId, lang, onClose }, ref) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const pendingHref = useRef<string | null>(null)
  const [scale, setScale] = useState(0.35)
  const [open, setOpen] = useState(false)
  const theme = deck.themes.find((item) => item.id === themeId)
  const src = THEME_PAGE_SRC[themeId]
  const title = theme ? themeTitle(theme, lang) : themeId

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
    pendingHref.current = null
    setOpen(false)
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setOpen(true))
    })
    return () => cancelAnimationFrame(id)
  }, [themeId])

  function requestClose(href: string) {
    if (pendingHref.current) return
    pendingHref.current = href
    setOpen(false)
  }

  useImperativeHandle(ref, () => ({ close: requestClose }))

  function onPanelTransitionEnd(e: TransitionEvent<HTMLElement>) {
    if (e.target !== e.currentTarget) return
    if (e.propertyName !== 'transform') return
    if (pendingHref.current) {
      const href = pendingHref.current
      pendingHref.current = null
      onClose(href)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose(`#/c/${country.id}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className={`theme-overlay${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="theme-overlay__scrim"
        aria-label="Закрыть"
        onClick={() => requestClose(`#/c/${country.id}`)}
      />
      <div
        className="theme-overlay__panel"
        ref={wrapRef}
        onTransitionEnd={onPanelTransitionEnd}
      >
        <div className="theme-sizer" style={{ width: SW * scale, height: SH * scale }}>
          {src ? (
            <img
              className="theme-slide"
              src={src}
              alt={title}
              width={SW}
              height={SH}
              style={{ width: SW, height: SH, transform: `scale(${scale})` }}
              draggable={false}
            />
          ) : (
            <div
              className="theme-fallback"
              style={{ width: SW, height: SH, transform: `scale(${scale})` }}
            >
              <p className="theme-fallback__kicker">
                <img className="flag" src={flagSrc(country.id)} alt="" />
                {countryName(country, lang)}
              </p>
              <p className="theme-fallback__caption">{UI[lang].themeCaption}</p>
              <h1 className="theme-fallback__title">{title}</h1>
            </div>
          )}
        </div>
      </div>
    </div>
  )
})
