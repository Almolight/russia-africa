import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MOTION_DASH_EXIT } from '../motion/enabled'
import { TextSwap } from '../motion/TextSwap'
import {
  catalogFullName,
  catalogName,
  catalogSorted,
  COUNTRY_CATALOG,
  findCatalog,
  type CatalogCountry,
} from './countryCatalog'
import { CountrySlide, DirsColumn } from './CountrySlide'
import { HomePage } from './HomePage'
import { ThemePage, type ThemePageHandle } from './ThemePage'
import { useShellFrame } from './shellZoom'
import { deck, type Lang } from './types'
import { UI } from './ui'
import './fonts.css'
import './panel.css'

const IDLE_ENABLED = true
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
  const [viewportEl, setViewportEl] = useState<HTMLDivElement | null>(null)
  const shell = useShellFrame(viewportEl)
  const [lang, setLang] = useState<Lang>(readLang)
  const themeRef = useRef<ThemePageHandle>(null)
  const [entranceDoneFor, setEntranceDoneFor] = useState<string | null>(null)
  const [ddOpen, setDdOpen] = useState(false)
  const [warnSec, setWarnSec] = useState(0)
  const lastTouchRef = useRef(Date.now())

  const routeCountryId = /^#\/c\/([^/]+)/.exec(hash)?.[1]
  const themeId = /^#\/c\/([^/]+)\/t\/([^/]+)/.exec(hash)?.[2]
  const routeCatalog = routeCountryId ? findCatalog(routeCountryId) : null

  const [viewCatalog, setViewCatalog] = useState<CatalogCountry | null>(routeCatalog)
  const [exiting, setExiting] = useState(false)
  const [dirsEnter, setDirsEnter] = useState(false)
  /** Hide dirs after exit until enter — avoids flash while slide mounts */
  const [dirsHold, setDirsHold] = useState(false)
  const pendingCatalogRef = useRef<CatalogCountry | null>(routeCatalog)
  const wasHomeRef = useRef(!routeCatalog)
  const dirsEnterTimerRef = useRef(0)

  const viewDeck = viewCatalog
    ? (deck.countries.find((c) => c.id === viewCatalog.id) ?? null)
    : null

  const countriesAz = useMemo(() => catalogSorted(lang), [lang])

  useEffect(() => {
    localStorage.setItem('ra-lang', lang)
  }, [lang])

  useEffect(() => {
    if (!viewCatalog) {
      setEntranceDoneFor(null)
      wasHomeRef.current = true
      setDirsEnter(false)
      setDirsHold(false)
    }
  }, [viewCatalog])

  useEffect(() => {
    if (!dirsEnter) return
    const t = window.setTimeout(() => setDirsEnter(false), 180 + 3 * 90 + 800)
    return () => window.clearTimeout(t)
  }, [dirsEnter])

  const bumpDirsEnter = useCallback(() => {
    // Keep hold until is-enter is on — otherwise one visible frame (flash → hide → slide)
    setDirsEnter(false)
    setDirsHold(true)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setDirsHold(false)
        setDirsEnter(true)
      })
    })
  }, [])

  useEffect(() => {
    const next = routeCatalog
    pendingCatalogRef.current = next

    if (exiting) return

    const cur = viewCatalog
    const leaving = Boolean(cur && (!next || next.id !== cur.id))

    if (leaving && MOTION_DASH_EXIT && !reduceMotion()) {
      window.clearTimeout(dirsEnterTimerRef.current)
      setExiting(true)
      setDirsEnter(false)
      // hold only after tile exit — keep blue column visible during slide-out
      setDirsHold(false)
      setDdOpen(false)
      return
    }

    if (cur?.id !== next?.id) {
      const fromHome = !cur && Boolean(next)
      setViewCatalog(next)
      setDdOpen(false)
      if (fromHome || wasHomeRef.current) {
        wasHomeRef.current = false
        bumpDirsEnter()
      } else if (next) {
        bumpDirsEnter()
      }
    }
  }, [routeCountryId, routeCatalog, viewCatalog, exiting, bumpDirsEnter])

  const onEntranceDone = useCallback(() => {
    if (viewCatalog) setEntranceDoneFor(viewCatalog.id)
  }, [viewCatalog])

  const onExitDone = useCallback(() => {
    const next = pendingCatalogRef.current
    window.clearTimeout(dirsEnterTimerRef.current)
    if (!next) {
      wasHomeRef.current = true
      setExiting(false)
      setViewCatalog(null)
      setDirsEnter(false)
      setDirsHold(false)
      return
    }
    setDirsHold(true)
    // Defer heavy CountrySlide mount off the exit-end frame
    startTransition(() => {
      setExiting(false)
      setViewCatalog(next)
    })
    // Dirs during block-rise (cheap CSS); charts wait for full rise
    dirsEnterTimerRef.current = window.setTimeout(bumpDirsEnter, 120)
  }, [bumpDirsEnter])

  const ui = UI[lang]
  const isHome = !viewCatalog
  const isTheme = Boolean(themeId && viewCatalog && !exiting)

  useEffect(() => {
    const place = themeId
      ? deck.themes.find((item) => item.id === themeId)?.[lang]
      : viewCatalog
        ? catalogFullName(viewCatalog, lang)
        : ui.choose
    document.title = place ? `${place} · Россия — Африка` : 'Россия — Африка'
  }, [viewCatalog, themeId, lang, ui.choose])

  // Idle auto-return
  useEffect(() => {
    if (!IDLE_ENABLED) return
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
    <div className="ra-viewport" ref={setViewportEl}>
      <div
        className="ra"
        style={{
          ['--shell-zoom' as string]: shell.zoom,
          ['--shell-x' as string]: `${shell.x}px`,
          ['--shell-y' as string]: `${shell.y}px`,
        }}
      >
        {isHome ? (
          <HomePage lang={lang} onOpen={(id) => go(`#/c/${id}`)} />
        ) : (
          <>
            <div className="ra-cbody">
              <div className="ra-stage-swap">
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
              </div>
              <DirsColumn
                catalog={viewCatalog!}
                lang={lang}
                disabled={exiting || dirsHold}
                enter={dirsEnter && !exiting && !dirsHold}
                exitOut={exiting}
                hold={dirsHold && !exiting}
                onTheme={(theme) => {
                  if (exiting || dirsHold) return
                  go(`#/c/${viewCatalog!.id}/t/${theme}`)
                }}
              />
            </div>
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
              <span className="ra-hint"><TextSwap text={ui.startHint} /></span>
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
                <TextSwap text={ui.home} />
              </button>
              <button
                type="button"
                className="ra-back"
                onClick={() => themeRef.current?.close(`#/c/${viewCatalog!.id}`)}
              >
                <IconLeft />
                <span><TextSwap text={ui.back} /></span>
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
                <TextSwap text={ui.home} />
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
                <span><TextSwap text={ui.all} /></span>
                <span style={{ color: '#4A5B70' }}>{COUNTRY_CATALOG.length}</span>
              </div>
              <div className="ra-ddgrid">
                {countriesAz.map((c, i) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`ra-ddi${c.id === viewCatalog.id ? ' on' : ''}`}
                    style={{ animationDelay: `${Math.floor(i / 14) * 30 + (i % 14) * 12}ms` }}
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
              {ui.idle}{' '}
              <span className="ra-toast__n">{warnSec}</span> {ui.sec}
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
