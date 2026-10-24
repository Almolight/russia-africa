import { TextSwap } from '../motion/TextSwap'
import { flagSrc } from './flags'
import { countryName, deck, type Lang } from './types'

export function HomePage({ lang, onOpen }: { lang: Lang; onOpen: (id: string) => void }) {
  return (
    <div className="home">
      <ul className="home-grid">
        {deck.countries.map((country) => (
          <li key={country.id}>
            <button type="button" className="home-card" onClick={() => onOpen(country.id)}>
              <img className="flag" src={flagSrc(country.id)} alt="" />
              <span className="home-name">
                <TextSwap text={countryName(country, lang)} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
