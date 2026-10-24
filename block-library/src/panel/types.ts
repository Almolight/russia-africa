import raw from '../data/deck.json'
import type { LString } from './localize'

export type Lang = 'ru' | 'en' | 'fr'

export type DeckBlock = {
  type: string
  x: number
  y: number
  w: number
  h: number
  props: Record<string, unknown>
}

export type Direction = {
  text: LString
  theme: string
  x: number
  y: number
  w: number
  h: number
  sizePt: number
}

export type Country = {
  id: string
  name: string
  nameEn: string
  nameFr: string
  flag: string
  slideName: string
  chrome: {
    title: { text: LString; x: number; y: number; w: number; h: number; sizePt: number }
    sidebar: { x: number; y: number; w: number; h: number; fill: string }
    directions: Direction[]
    rules: { x: number; y: number; w: number }[]
  }
  blocks: DeckBlock[]
}

export type Theme = { id: string; ru: string; en: string; fr: string }

export type Deck = {
  slide: { wIn: number; hIn: number; ppi: number }
  themes: Theme[]
  countries: Country[]
}

export const deck = raw as unknown as Deck

export function countryName(country: Country, lang: Lang) {
  if (lang === 'en') return country.nameEn
  if (lang === 'fr') return country.nameFr
  return country.name
}

export function themeTitle(theme: Theme, lang: Lang) {
  return theme[lang]
}
