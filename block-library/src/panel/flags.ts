import { findCatalog } from './countryCatalog'

/** ISO fallback for legacy /flags/{iso}.png (gallery / deck-only). */
export const ISO: Record<string, string> = {
  burundi: 'bi',
  gabon: 'ga',
  egypt: 'eg',
  zimbabwe: 'zw',
  kenya: 'ke',
  comoros: 'km',
  mauritius: 'mu',
  malawi: 'mw',
  morocco: 'ma',
  rwanda: 'rw',
  seychelles: 'sc',
  sudan: 'sd',
  tanzania: 'tz',
  'eq-guinea': 'gq',
  eritrea: 'er',
  eswatini: 'sz',
  ethiopia: 'et',
  'south-africa': 'za',
  'south-sudan': 'ss',
}

export function flagSrc(id: string) {
  const cat = findCatalog(id)
  if (cat?.flag) return cat.flag
  const iso = ISO[id]
  return iso ? `/flags/${iso}.png` : ''
}
