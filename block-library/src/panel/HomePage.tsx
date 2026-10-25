import { TextSwap } from '../motion/TextSwap'
import { catalogName, COUNTRY_CATALOG } from './countryCatalog'
import type { Lang } from './types'
import { UI } from './ui'

export function HomePage({ lang, onOpen }: { lang: Lang; onOpen: (id: string) => void }) {
  const ui = UI[lang]
  return (
    <div className="ra-screen ra-blue">
      <img className="ra-shardbot" src="/brand/corner_shards.png" alt="" aria-hidden="true" />
      <img
        className="ra-home-logo"
        src="/brand/logo_russia_africa_white.png"
        alt="Россия — Африка. Москва 2026"
      />
      <h1 className="ra-sr">{ui.choose}</h1>
      <div className="ra-grid">
        {COUNTRY_CATALOG.map((country, i) => (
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
            <span className="nm">
              <TextSwap text={catalogName(country, lang)} />
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
