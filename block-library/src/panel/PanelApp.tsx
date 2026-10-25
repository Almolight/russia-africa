import { useCallback, useEffect, useRef, useState } from 'react'
import { MOTION_DASH_EXIT } from '../motion/enabled'
import { TextSwap } from '../motion/TextSwap'
import {
  catalogName,
  COUNTRY_CATALOG,
  findCatalog,
  type CatalogCountry,
} from './countryCatalog'
import { CountrySlide } from './CountrySlide'
import { HomePage } from './HomePage'
import { ThemePage, type ThemePageHandle } from './ThemePage'
import { deck, type Lang } from './types'
import { UI } from './ui'
import './fonts.css'
import './panel.css'

const IDLE_SECONDS = 60
const WARN_SECONDS = 10

function readLang(): Lang {
  const saved = localStorage.getItem('ra-lang')
  if (saved === 'en' || saved === 'fr') return saved
  return 'ru'
}

function reduceMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function IconHome() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M10 21v-6h4v6" />
    </svg>
  )
}

function IconUp() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6 15 6-6 6 6" />
    </svg>
  )
}

function IconLeft() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="m11 18-6-6 6-6" />
    </svg>
  )
}

export function PanelApp({ hash }: { hash: string }) {
  const [lang, setLang] = useState<Lang>(readLang)
  const themeRef = useRef<ThemePageHandle>(null)
  const canvasRef = useRef<HTMLDivElement>(null)
  const [entranceDoneFor, setEntranceDoneFor] = useState<string | null>(null)
  const [ddOpen, setDdOpen] = useState(false)
  const [warnSec, setWarnSec] = useState(0)
  const lastTouchRef = useRef(Date.now())

  const routeCountryId = /^#\/c\/([^/]+)/.exec(hash)?.[1]
  const themeId = /^#\/c\/([^/]+)\/t\/([^/]+)/.exec(hash)?.[2]
  const routeCatalog = routeCountryId ? findCatalog(routeCountryId) : null

  const [viewCatalog, setViewCatalog] = useState<CatalogCountry | null>(routeCatalog)
  const [exiting, setExiting] = useState(false)
  const pendingCatalogRef = useRef<CatalogCountry | null>(routeCatalog)

  const viewDeck = viewCatalog
    ? (deck.countries.find((c) => c.id === viewCatalog.id) ?? null)
    : null

  useEffect(() => {
    localStorage.setItem('ra-lang', lang)
  }, [lang])

  useEffect(() => {
    if (!viewCatalog) setEntranceDoneFor(null)
  }, [viewCatalog])

  useEffect(() => {
    const next = routeCatalog
    pendingCatalogRef.current = next

    if (exiting) return

    const cur = viewCatalog
    const leaving = Boolean(cur && (!next || next.id !== cur.id))

    if (leaving && MOTION_DASH_EXIT && !reduceMotion()) {
      setExiting(true)
      setDdOpen(false)
      return
    }

    if (cur?.id !== next?.id) {
      setViewCatalog(next)
      setDdOpen(false)
    }
  }, [routeCountryId, routeCatalog, viewCatalog, exiting])

  const onEntranceDone = useCallback(() => {
    if (viewCatalog) setEntranceDoneFor(viewCatalog.id)
  }, [viewCatalog])

  const onExitDone = useCallback(() => {
    setExiting(false)
    setViewCatalog(pendingCatalogRef.current)
  }, [])

  const ui = UI[lang]
  const isHome = !viewCatalog
  const isTheme = Boolean(themeId && viewCatalog && !exiting)

  useEffect(() => {
    const place = themeId
      ? deck.themes.find((item) => item.id === themeId)?.[lang]
      : viewCatalog
        ? catalogName(viewCatalog, lang)
        : ui.choose
    document.title = place ? `${place} · Россия — Африка` : 'Россия — Африка'
  }, [viewCatalog, themeId, lang, ui.choose])

  // Fit 1920×1080 canvas to viewport
  useEffect(() => {
    const el = canvasRef.current
    if (!el) return
    const fit = () => {
      const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080)
      el.style.transform = `scale(${s})`
      el.style.marginLeft = `${(window.innerWidth - 1920 * s) / 2}px`
      el.style.marginTop = `${(window.innerHeight - 1080 * s) / 2}px`
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])

  // Idle auto-return
  useEffect(() => {
    const bump = () => {
      lastTouchRef.current = Date.now()
      setWarnSec(0)
    }
    const onPtr = () => bump()
    window.addEventListener('pointerdown', onPtr)
    const timer = window.setInterval(() => {
      if (isHome && !themeId) {
        setWarnSec(0)
        return
      }
      const idle = (Date.now() - lastTouchRef.current) / 1000
      const left = IDLE_SECONDS - idle
      if (left <= 0) {
        setWarnSec(0)
        setLang('ru')
        setDdOpen(false)
        window.location.hash = '#/'
        lastTouchRef.current = Date.now()
        return
      }
      if (left <= WARN_SECONDS) setWarnSec(Math.ceil(left))
      else setWarnSec(0)
    }, 250)
    return () => {
      window.removeEventListener('pointerdown', onPtr)
      window.clearInterval(timer)
    }
  }, [isHome, themeId])

  function go(next: string) {
    window.location.hash = next
  }

  function setLanguage(code: Lang) {
    setLang(code)
  }

  const langs = (
    <div className={`ra-langs${isHome ? ' solid' : ''}`} role="group" aria-label="Язык / Language / Langue">
      {(['ru', 'en', 'fr'] as const).map((code) => (
        <button
          key={code}
          type="button"
          className={`ra-lang${code === lang ? ' on' : ''}`}
          aria-pressed={code === lang}
          onClick={() => setLanguage(code)}
        >
          {code.toUpperCase()}
        </button>
      ))}
    </div>
  )

  return (
    <div className="ra-viewport">
      <div className="ra" ref={canvasRef}>
        {isHome ? (
          <HomePage lang={lang} onOpen={(id) => go(`#/c/${id}`)} />
        ) : (
          <>
            <CountrySlide
              key={viewCatalog!.id}
              catalog={viewCatalog!}
              country={viewDeck}
              lang={lang}
              playEntrance={!exiting && entranceDoneFor !== viewCatalog!.id}
              onEntranceDone={onEntranceDone}
              exiting={exiting}
              onExitDone={onExitDone}
              onTheme={(theme) => {
                if (exiting) return
                go(`#/c/${viewCatalog!.id}/t/${theme}`)
              }}
            />
            {isTheme ? (
              <ThemePage
                key={themeId}
                ref={themeRef}
                catalog={viewCatalog!}
                themeId={themeId!}
                lang={lang}
                onClose={go}
              />
            ) : null}
          </>
        )}

        <footer
          className={`ra-bar${isHome ? '' : ' ra-blue'}`}
          style={isHome ? { top: 968, height: 112, padding: '0 64px' } : undefined}
        >
          {!isHome ? <img className="ra-band" src="/brand/band_horizontal.png" alt="" aria-hidden="true" /> : null}

          {isHome ? (
            <>
              <span className="ra-hint">{ui.startHint}</span>
              <span style={{ flex: 1 }} />
              {langs}
            </>
          ) : isTheme ? (
            <>
              <button
                type="button"
                className="ra-home"
                disabled={exiting}
                onClick={() => {
                  if (exiting) return
                  themeRef.current?.close('#/')
                }}
              >
                <IconHome />
                {ui.home}
              </button>
              <button
                type="button"
                className="ra-back"
                onClick={() => themeRef.current?.close(`#/c/${viewCatalog!.id}`)}
              >
                <IconLeft />
                <span>{ui.back}</span>
                <span className="ra-backchip">
                  <img src={viewCatalog!.flag} alt="" />
                  <span>
                    <TextSwap text={catalogName(viewCatalog!, lang)} />
                  </span>
                </span>
              </button>
              <span style={{ flex: 1 }} />
              {langs}
              <span className="ra-vdiv" aria-hidden="true" />
              <img className="ra-barlogo" src="/brand/logo_russia_africa_white.png" alt="Россия — Африка. Москва 2026" />
            </>
          ) : (
            <>
              <button
                type="button"
                className="ra-home"
                disabled={exiting}
                onClick={() => {
                  if (exiting) return
                  go('#/')
                }}
              >
                <IconHome />
                {ui.home}
              </button>
              <button
                type="button"
                className="ra-sel"
                id="sel"
                aria-expanded={ddOpen}
                aria-haspopup="dialog"
                disabled={exiting}
                onClick={() => setDdOpen((v) => !v)}
              >
                <img className="ra-selflag" src={viewCatalog!.flag} alt="" />
                <span className="ra-selname">
                  <TextSwap text={catalogName(viewCatalog!, lang)} />
                </span>
                <span className="ra-chev">
                  <IconUp />
                </span>
              </button>
              <span style={{ flex: 1 }} />
              {langs}
              <span className="ra-vdiv" aria-hidden="true" />
              <img className="ra-barlogo" src="/brand/logo_russia_africa_white.png" alt="Россия — Африка. Москва 2026" />
            </>
          )}
        </footer>

        {ddOpen && viewCatalog && !isTheme ? (
          <>
            <button
              type="button"
              className="ra-scrim"
              aria-label={ui.close}
              onClick={() => setDdOpen(false)}
            />
            <div className="ra-dd" role="dialog" aria-label={ui.all}>
              <div className="ra-ddhead">
                <span>{ui.all}</span>
                <span style={{ color: '#4A5B70' }}>{COUNTRY_CATALOG.length}</span>
              </div>
              <div className="ra-ddgrid">
                {COUNTRY_CATALOG.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`ra-ddi${c.id === viewCatalog.id ? ' on' : ''}`}
                    onClick={() => {
                      setDdOpen(false)
                      go(`#/c/${c.id}`)
                    }}
                  >
                    <span className="ra-fl">
                      <img src={c.flag} alt="" />
                    </span>
                    <span className="nm">{catalogName(c, lang)}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : null}

        {warnSec > 0 ? (
          <div className="ra-toast" role="status">
            <span>
              {ui.idle} {warnSec} {ui.sec}
            </span>
            <button
              type="button"
              className="ra-stay"
              onClick={() => {
                lastTouchRef.current = Date.now()
                setWarnSec(0)
              }}
            >
              {ui.stay}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
