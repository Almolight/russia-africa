import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type TransitionEvent,
} from 'react'
import { TextSwap } from '../motion/TextSwap'
import { catalogName, type CatalogCountry } from './countryCatalog'
import { deck, themeTitle, type Lang } from './types'
import {
  THEME_KIND_CLASS,
  THEME_LAYOUTS,
  themeLayoutImg,
  type ThemeCropBlock,
} from './themeLayouts'
import { THEME_SCENES, ThemeSlide } from './ThemeSlide'
import { UI } from './ui'

export type ThemePageHandle = {
  /** Уехать за край, затем onClose(href) */
  close: (href: string) => void
}

function ThemeCrop({
  block,
  src,
  imgW,
}: {
  block: ThemeCropBlock
  src: string
  imgW: number
}) {
  return (
    <div
      className={THEME_KIND_CLASS[block.kind] ?? 'ra-blk rise'}
      style={{
        left: block.x,
        top: block.y,
        width: block.w,
        height: block.h,
        animationDelay: `${block.delay}ms`,
      }}
    >
      <img
        src={src}
        alt=""
        style={{
          left: -block.ix,
          top: -block.iy,
          width: imgW,
        }}
        draggable={false}
      />
    </div>
  )
}

export const ThemePage = forwardRef<
  ThemePageHandle,
  {
    catalog: CatalogCountry
    themeId: string
    lang: Lang
    onClose: (href: string) => void
  }
>(function ThemePage({ catalog, themeId, lang, onClose }, ref) {
  const panelRef = useRef<HTMLElement>(null)
  const pendingHref = useRef<string | null>(null)
  const shot =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('shot')
  const [open, setOpen] = useState(shot)
  const theme = deck.themes.find((item) => item.id === themeId)
  const scene = THEME_SCENES[themeId]
  const layout = THEME_LAYOUTS[themeId]
  const themeImg = layout ? themeLayoutImg(layout, lang) : ''
  const title = theme ? themeTitle(theme, lang) : themeId

  useEffect(() => {
    pendingHref.current = null
    if (shot) {
      setOpen(true)
      return
    }
    setOpen(false)
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => setOpen(true))
    })
    return () => cancelAnimationFrame(id)
  }, [themeId, shot])

  function requestClose(href: string) {
    if (pendingHref.current) return
    pendingHref.current = href
    setOpen(false)
  }

  useImperativeHandle(ref, () => ({ close: requestClose }))

  function onPanelTransitionEnd(e: TransitionEvent<HTMLElement>) {
    if (e.target !== e.currentTarget) return
    if (e.propertyName !== 'transform' && e.propertyName !== 'opacity') return
    if (pendingHref.current) {
      const href = pendingHref.current
      pendingHref.current = null
      onClose(href)
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestClose(`#/c/${catalog.id}`)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className={`theme-overlay${open ? ' is-open' : ''}${shot ? ' is-shot' : ''}`}>
      <button
        type="button"
        className="theme-overlay__scrim"
        aria-label={UI[lang].close}
        onClick={() => requestClose(`#/c/${catalog.id}`)}
      />
      <main
        className="theme-overlay__panel ra-tbody"
        ref={panelRef}
        onTransitionEnd={onPanelTransitionEnd}
      >
        <h1 className="ra-sr">
          <TextSwap text={title} />
        </h1>
        {scene ? (
          <ThemeSlide scene={scene} lang={lang} />
        ) : layout ? (
          <>
            <div className="ra-tl" style={{ width: layout.lw, background: layout.bg }}>
              {layout.L.map((block, i) => (
                <ThemeCrop
                  key={`L-${i}-${block.x}-${block.y}`}
                  block={block}
                  src={themeImg}
                  imgW={layout.iwL}
                />
              ))}
            </div>
            <img
              className="ra-strip"
              src="/brand/strip_vertical.png"
              alt=""
              aria-hidden="true"
              style={{ left: layout.lw }}
            />
            {layout.R.map((block, i) => (
              <ThemeCrop
                key={`R-${i}-${block.x}-${block.y}`}
                block={block}
                src={themeImg}
                imgW={layout.iwR}
              />
            ))}
          </>
        ) : (
          <div className="theme-fallback theme-fallback--fill">
            <p className="theme-fallback__kicker">
              <img className="flag" src={catalog.flag} alt="" />
              <TextSwap text={catalogName(catalog, lang)} />
            </p>
            <p className="theme-fallback__caption">{UI[lang].themeCaption}</p>
            <h2 className="theme-fallback__title">
              <TextSwap text={title} />
            </h2>
          </div>
        )}
      </main>
    </div>
  )
})
