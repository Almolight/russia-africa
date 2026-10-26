import type { Lang } from './types'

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

export const COUNTRY_CATALOG: CatalogCountry[] = [
  {
    "id": "algeria",
    "ru": "Алжир",
    "en": "Algeria",
    "fr": "Algérie",
    "flag": "/flags54/01_algeria.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "angola",
    "ru": "Ангола",
    "en": "Angola",
    "fr": "Angola",
    "flag": "/flags54/02_angola.png",
    "themes": [
      "energy",
      "info",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "benin",
    "ru": "Бенин",
    "en": "Benin",
    "fr": "Bénin",
    "flag": "/flags54/03_benin.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "botswana",
    "ru": "Ботсвана",
    "en": "Botswana",
    "fr": "Botswana",
    "flag": "/flags54/04_botswana.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "burkina-faso",
    "ru": "Буркина-Фасо",
    "en": "Burkina Faso",
    "fr": "Burkina Faso",
    "flag": "/flags54/05_burkina_faso.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "burundi",
    "ru": "Бурунди",
    "en": "Burundi",
    "fr": "Burundi",
    "flag": "/flags54/06_burundi.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "gabon",
    "ru": "Габон",
    "en": "Gabon",
    "fr": "Gabon",
    "flag": "/flags54/07_gabon.png",
    "themes": [
      "energy",
      "human",
      "finance"
    ],
    "hasDeck": true
  },
  {
    "id": "the-gambia",
    "ru": "Гамбия",
    "en": "The Gambia",
    "fr": "Gambie",
    "flag": "/flags54/08_the_gambia.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "ghana",
    "ru": "Гана",
    "en": "Ghana",
    "fr": "Ghana",
    "flag": "/flags54/09_ghana.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "guinea",
    "ru": "Гвинея",
    "en": "Guinea",
    "fr": "Guinée",
    "flag": "/flags54/10_guinea.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "guinea-bissau",
    "ru": "Гвинея-Бисау",
    "en": "Guinea-Bissau",
    "fr": "Guinée-Bissau",
    "flag": "/flags54/11_guinea_bissau.png",
    "themes": [
      "logistics",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "djibouti",
    "ru": "Джибути",
    "en": "Djibouti",
    "fr": "Djibouti",
    "flag": "/flags54/12_djibouti.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "egypt",
    "ru": "Египет",
    "en": "Egypt",
    "fr": "Egypte",
    "flag": "/flags54/13_egypt.png",
    "themes": [
      "food",
      "energy",
      "logistics"
    ],
    "hasDeck": true
  },
  {
    "id": "zambia",
    "ru": "Замбия",
    "en": "Zambia",
    "fr": "Zambie",
    "flag": "/flags54/14_zambia.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "zimbabwe",
    "ru": "Зимбабве",
    "en": "Zimbabwe",
    "fr": "Zimbabwe",
    "flag": "/flags54/15_zimbabwe.png",
    "themes": [
      "energy",
      "finance",
      "food"
    ],
    "hasDeck": true
  },
  {
    "id": "cabo-verde",
    "ru": "Кабо-Верде",
    "en": "Cabo Verde",
    "fr": "Cabo Verde",
    "flag": "/flags54/16_cabo_verde.png",
    "themes": [
      "energy",
      "logistics",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "cameroon",
    "ru": "Камерун",
    "en": "Cameroon",
    "fr": "Cameroun",
    "flag": "/flags54/17_cameroon.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "kenya",
    "ru": "Кения",
    "en": "Kenya",
    "fr": "Kenya",
    "flag": "/flags54/18_kenya.png",
    "themes": [
      "food",
      "logistics",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "comoros",
    "ru": "Коморские Острова",
    "en": "Comoros",
    "fr": "Comores",
    "flag": "/flags54/19_comoros.png",
    "themes": [
      "energy",
      "human",
      "urban"
    ],
    "hasDeck": true
  },
  {
    "id": "drc",
    "ru": "ДРК",
    "en": "DRC",
    "fr": "RDC",
    "flag": "/flags54/20_drc.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "congo",
    "ru": "Конго",
    "en": "Congo",
    "fr": "Congo",
    "flag": "/flags54/21_congo.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "cote-d-ivoire",
    "ru": "Кот-д’Ивуар",
    "en": "Côte d’Ivoire",
    "fr": "Côte d’Ivoire",
    "flag": "/flags54/22_cote_divoire.png",
    "themes": [
      "food",
      "human",
      "urban"
    ],
    "hasDeck": true
  },
  {
    "id": "lesotho",
    "ru": "Лесото",
    "en": "Lesotho",
    "fr": "Lesotho",
    "flag": "/flags54/23_lesotho.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "liberia",
    "ru": "Либерия",
    "en": "Liberia",
    "fr": "Libéria",
    "flag": "/flags54/24_liberia.png",
    "themes": [
      "energy",
      "logistics",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "libya",
    "ru": "Ливия",
    "en": "Libya",
    "fr": "Libye",
    "flag": "/flags54/25_libya.png",
    "themes": [
      "energy",
      "food",
      "logistics"
    ],
    "hasDeck": true
  },
  {
    "id": "mauritius",
    "ru": "Маврикий",
    "en": "Mauritius",
    "fr": "Maurice",
    "flag": "/flags54/26_mauritius.png",
    "themes": [
      "urban",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "mauritania",
    "ru": "Мавритания",
    "en": "Mauritania",
    "fr": "Mauritanie",
    "flag": "/flags54/27_mauritania.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "madagascar",
    "ru": "Мадагаскар",
    "en": "Madagascar",
    "fr": "Madagascar",
    "flag": "/flags54/28_madagascar.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "malawi",
    "ru": "Малави",
    "en": "Malawi",
    "fr": "Malawi",
    "flag": "/flags54/29_malawi.png",
    "themes": [
      "food",
      "energy",
      "finance"
    ],
    "hasDeck": true
  },
  {
    "id": "mali",
    "ru": "Мали",
    "en": "Mali",
    "fr": "Mali",
    "flag": "/flags54/30_mali.png",
    "themes": [
      "energy",
      "food",
      "logistics"
    ],
    "hasDeck": true
  },
  {
    "id": "morocco",
    "ru": "Марокко",
    "en": "Morocco",
    "fr": "Maroc",
    "flag": "/flags54/31_morocco.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "mozambique",
    "ru": "Мозамбик",
    "en": "Mozambique",
    "fr": "Mozambique",
    "flag": "/flags54/32_mozambique.png",
    "themes": [
      "food",
      "logistics",
      "energy"
    ],
    "hasDeck": true
  },
  {
    "id": "namibia",
    "ru": "Намибия",
    "en": "Namibia",
    "fr": "Namibie",
    "flag": "/flags54/33_namibia.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "niger",
    "ru": "Нигер",
    "en": "Niger",
    "fr": "Niger",
    "flag": "/flags54/34_niger.png",
    "themes": [
      "food",
      "energy",
      "info"
    ],
    "hasDeck": true
  },
  {
    "id": "nigeria",
    "ru": "Нигерия",
    "en": "Nigeria",
    "fr": "Nigéria",
    "flag": "/flags54/35_nigeria.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "rwanda",
    "ru": "Руанда",
    "en": "Rwanda",
    "fr": "Rwanda",
    "flag": "/flags54/36_rwanda.png",
    "themes": [
      "energy",
      "human",
      "info"
    ],
    "hasDeck": true
  },
  {
    "id": "sao-tome-and-principe",
    "ru": "Сан-Томе и Принсипи",
    "en": "São Tomé and Príncipe",
    "fr": "Sao Tomé-et-Principe",
    "flag": "/flags54/37_sao_tome_and_principe.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "seychelles",
    "ru": "Сейшельские Острова",
    "en": "Seychelles",
    "fr": "Seychelles",
    "flag": "/flags54/38_seychelles.png",
    "themes": [
      "urban",
      "food",
      "info"
    ],
    "hasDeck": true
  },
  {
    "id": "sierra-leone",
    "ru": "Сьерра-Леоне",
    "en": "Sierra Leone",
    "fr": "Sierra Leone",
    "flag": "/flags54/39_sierra_leone.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "senegal",
    "ru": "Сенегал",
    "en": "Senegal",
    "fr": "Sénégal",
    "flag": "/flags54/40_senegal.png",
    "themes": [
      "food",
      "human",
      "info"
    ],
    "hasDeck": true
  },
  {
    "id": "somalia",
    "ru": "Сомали",
    "en": "Somalia",
    "fr": "Somalie",
    "flag": "/flags54/41_somalia.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "sudan",
    "ru": "Судан",
    "en": "Sudan",
    "fr": "Soudan",
    "flag": "/flags54/42_sudan.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "tanzania",
    "ru": "Танзания",
    "en": "Tanzania",
    "fr": "Tanzanie",
    "flag": "/flags54/43_tanzania.png",
    "themes": [
      "energy",
      "logistics",
      "food"
    ],
    "hasDeck": true
  },
  {
    "id": "togo",
    "ru": "Того",
    "en": "Togo",
    "fr": "Togo",
    "flag": "/flags54/44_togo.png",
    "themes": [
      "energy",
      "logistics",
      "food"
    ],
    "hasDeck": true
  },
  {
    "id": "tunisia",
    "ru": "Тунис",
    "en": "Tunisia",
    "fr": "Tunisie",
    "flag": "/flags54/45_tunisia.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "uganda",
    "ru": "Уганда",
    "en": "Uganda",
    "fr": "Ouganda",
    "flag": "/flags54/46_uganda.png",
    "themes": [
      "human",
      "energy",
      "logistics"
    ],
    "hasDeck": true
  },
  {
    "id": "car",
    "ru": "ЦАР",
    "en": "CAR",
    "fr": "RCA",
    "flag": "/flags54/47_car.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "chad",
    "ru": "Чад",
    "en": "Chad",
    "fr": "Tchad",
    "flag": "/flags54/48_chad.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "eq-guinea",
    "ru": "Экваториальная Гвинея",
    "en": "Equatorial Guinea",
    "fr": "Guinée Équatoriale",
    "flag": "/flags54/49_equatorial_guinea.png",
    "themes": [
      "energy",
      "logistics",
      "food"
    ],
    "hasDeck": true
  },
  {
    "id": "eritrea",
    "ru": "Эритрея",
    "en": "Eritrea",
    "fr": "Érythrée",
    "flag": "/flags54/50_eritrea.png",
    "themes": [
      "energy",
      "logistics",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "eswatini",
    "ru": "Эсватини",
    "en": "Eswatini",
    "fr": "Eswatini",
    "flag": "/flags54/51_eswatini.png",
    "themes": [
      "food",
      "energy",
      "human"
    ],
    "hasDeck": true
  },
  {
    "id": "ethiopia",
    "ru": "Эфиопия",
    "en": "Ethiopia",
    "fr": "Éthiopie",
    "flag": "/flags54/52_ethiopia.png",
    "themes": [
      "energy",
      "food",
      "urban"
    ],
    "hasDeck": true
  },
  {
    "id": "south-africa",
    "ru": "ЮАР",
    "en": "South Africa",
    "fr": "Afrique du Sud",
    "flag": "/flags54/53_south_africa.png",
    "themes": [
      "energy",
      "logistics",
      "food"
    ],
    "hasDeck": true
  },
  {
    "id": "south-sudan",
    "ru": "Южный Судан",
    "en": "South Sudan",
    "fr": "Soudan du Sud",
    "flag": "/flags54/54_south_sudan.png",
    "themes": [
      "energy",
      "food",
      "human"
    ],
    "hasDeck": true
  }
]

export function catalogName(c: CatalogCountry, lang: Lang) {
  if (lang === 'en') return c.en
  if (lang === 'fr') return c.fr
  return c.ru
}

/** Сортировка по алфавиту имени на выбранном языке. */
export function catalogSorted(lang: Lang): CatalogCountry[] {
  const locale = lang === 'en' ? 'en' : lang === 'fr' ? 'fr' : 'ru'
  return [...COUNTRY_CATALOG].sort((a, b) =>
    catalogName(a, lang).localeCompare(catalogName(b, lang), locale, { sensitivity: 'base' }),
  )
}

export function findCatalog(id: string) {
  return COUNTRY_CATALOG.find((c) => c.id === id) ?? null
}
