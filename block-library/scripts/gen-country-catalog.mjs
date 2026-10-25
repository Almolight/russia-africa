import fs from 'fs'

const rows = JSON.parse(fs.readFileSync('src/panel/_catalog_gen.json', 'utf8'))

const out = `import type { Lang } from './types'

export type CatalogCountry = {
  id: string
  ru: string
  en: string
  fr: string
  flag: string
  /** Theme ids from deck (empty if no card yet) */
  themes: string[]
  hasDeck: boolean
}

export const THEME_NUM_TO_ID: Record<number, string> = {
  1: 'food',
  2: 'energy',
  3: 'logistics',
  4: 'finance',
  5: 'info',
  6: 'urban',
  7: 'human',
}

export const THEME_THUMB: Record<string, string> = {
  food: '/theme_thumbs/theme_1.jpg',
  energy: '/theme_thumbs/theme_2.jpg',
  logistics: '/theme_thumbs/theme_3.jpg',
  finance: '/theme_thumbs/theme_4.jpg',
  info: '/theme_thumbs/theme_5.jpg',
  urban: '/theme_thumbs/theme_6.jpg',
  human: '/theme_thumbs/theme_7.jpg',
}

export const COUNTRY_CATALOG: CatalogCountry[] = ${JSON.stringify(rows, null, 2)}

export function catalogName(c: CatalogCountry, lang: Lang) {
  if (lang === 'en') return c.en
  if (lang === 'fr') return c.fr
  return c.ru
}

export function findCatalog(id: string) {
  return COUNTRY_CATALOG.find((c) => c.id === id) ?? null
}
`

fs.writeFileSync('src/panel/countryCatalog.ts', out)
fs.unlinkSync('src/panel/_catalog_gen.json')
console.log('wrote countryCatalog.ts', rows.length)
