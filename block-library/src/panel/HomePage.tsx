import { useMemo } from 'react'
import { TextSwap } from '../motion/TextSwap'
import { catalogName, catalogSorted } from './countryCatalog'
import type { Lang } from './types'
import { UI } from './ui'

export function HomePage({ lang, onOpen }: { lang: Lang; onOpen: (id: string) => void }) {
  const ui = UI[lang]
  const countries = useMemo(() => catalogSorted(lang), [lang])
  return (
    <div className="ra-screen ra-blue">
      <img className="ra-shardbot" src="/brand/corner_shards.png" alt="" aria-hidden="true" />
      <img
        className="ra-home-logo"
        src="/brand/logo_russia_africa_white.png"
        alt="Россия — Африка. Москва 2026"
      />
      <img
        className="ra-roscongress"
        src={
          lang === 'ru'
            ? '/brand/logo_roscongress_rus_white.png'
            : '/brand/logo_roscongress_eng_white.png'
        }
        alt={lang === 'ru' ? 'Росконгресс' : 'Roscongress'}
      />
      <h1 className="ra-sr"><TextSwap text={ui.choose} /></h1>
      {/* key=lang — полный remount сетки, все плитки заново raUp в новом A–Z */}
      <div className="ra-grid" key={lang}>
        {countries.map((country, i) => (
          <button
            key={country.id}
            type="button"
            className="ra-plq"
            style={{ animationDelay: `${Math.floor(i / 6) * 45 + (i % 6) * 18}ms` }}
            onClick={() => onOpen(country.id)}
          >
            <span className="ra-fl">
              <img src={country.flag} alt="" />
            </span>
            <span className="nm">{catalogName(country, lang)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
