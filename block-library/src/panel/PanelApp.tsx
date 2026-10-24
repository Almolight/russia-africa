import { useCallback, useEffect, useRef, useState } from 'react'
import { MOTION_DASH_EXIT } from '../motion/enabled'
import { CountrySlide } from './CountrySlide'
import { HomePage } from './HomePage'
import { ThemePage, type ThemePageHandle } from './ThemePage'
import { countryName, deck, type Country, type Lang } from './types'
import { UI } from './ui'
import './panel.css'

function readLang(): Lang {
  const saved = localStorage.getItem('ra-lang')
  if (saved === 'en' || saved === 'fr') return saved
  return 'ru'
}

function reduceMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function PanelApp({ hash }: { hash: string }) {
  const [lang, setLang] = useState<Lang>(readLang)
  const themeRef = useRef<ThemePageHandle>(null)
  /** countryId, для которого entrance уже сыграл (не повторять после темы) */
  const [entranceDoneFor, setEntranceDoneFor] = useState<string | null>(null)

  const routeCountryId = /^#\/c\/([^/]+)/.exec(hash)?.[1]
  const themeId = /^#\/c\/([^/]+)\/t\/([^/]+)/.exec(hash)?.[2]
  const routeCountry = deck.countries.find((item) => item.id === routeCountryId) ?? null

  /** Пока играет exit — держим предыдущую страну на экране */
  const [viewCountry, setViewCountry] = useState<Country | null>(routeCountry)
  const [exiting, setExiting] = useState(false)
  const pendingCountryRef = useRef<Country | null>(routeCountry)

  useEffect(() => {
    localStorage.setItem('ra-lang', lang)
  }, [lang])

  useEffect(() => {
    if (!viewCountry) setEntranceDoneFor(null)
  }, [viewCountry])

  useEffect(() => {
    const next = routeCountry
    pendingCountryRef.current = next

    if (exiting) return

    const cur = viewCountry
    const leaving = Boolean(cur && (!next || next.id !== cur.id))

    if (leaving && MOTION_DASH_EXIT && !reduceMotion()) {
      setExiting(true)
      return
    }

    if (cur?.id !== next?.id) setViewCountry(next)
  }, [routeCountryId, routeCountry, viewCountry, exiting])

  const onEntranceDone = useCallback(() => {
    if (viewCountry) setEntranceDoneFor(viewCountry.id)
  }, [viewCountry])

  const onExitDone = useCallback(() => {
    setExiting(false)
    setViewCountry(pendingCountryRef.current)
  }, [])

  const ui = UI[lang]

  useEffect(() => {
    const place = themeId
      ? deck.themes.find((item) => item.id === themeId)?.[lang]
      : viewCountry
        ? countryName(viewCountry, lang)
        : ui.lead
    document.title = place ? `${place} · Россия — Африка` : 'Россия — Африка'
  }, [viewCountry, themeId, lang, ui.lead])

  function go(next: string) {
    window.location.hash = next
  }

  const isHome = !viewCountry

  return (
    <div className="panel">
      {isHome ? (
        <HomePage lang={lang} onOpen={(id) => go(`#/c/${id}`)} />
      ) : (
        <>
          <CountrySlide
            key={viewCountry!.id}
            country={viewCountry!}
            lang={lang}
            playEntrance={!exiting && entranceDoneFor !== viewCountry!.id}
            onEntranceDone={onEntranceDone}
            exiting={exiting}
            onExitDone={onExitDone}
            onTheme={(theme) => {
              if (exiting) return
              go(`#/c/${viewCountry!.id}/t/${theme}`)
            }}
          />
          {themeId && !exiting ? (
            <ThemePage
              key={themeId}
              ref={themeRef}
              country={viewCountry!}
              themeId={themeId}
              lang={lang}
              onClose={go}
            />
          ) : null}
        </>
      )}

      <footer className={`panel-bar${isHome ? ' panel-bar--home' : ''}`}>
        {!isHome ? (
          <div className="panel-nav">
            <button
              type="button"
              className="panel-link"
              disabled={exiting}
              onClick={() => {
                if (exiting) return
                if (themeId) themeRef.current?.close('#/')
                else go('#/')
              }}
            >
              {ui.home}
            </button>
            {themeId && !exiting ? (
              <button
                type="button"
                className="panel-link"
                onClick={() => themeRef.current?.close(`#/c/${viewCountry!.id}`)}
              >
                {ui.back}
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="panel-langs">
          {(['ru', 'en', 'fr'] as const).map((code) => (
            <button
              key={code}
              type="button"
              className={code === lang ? 'is-on' : ''}
              onClick={() => setLang(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </footer>
    </div>
  )
}
