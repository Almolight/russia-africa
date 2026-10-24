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
  const iso = ISO[id]
  return iso ? `/flags/${iso}.png` : ''
}
