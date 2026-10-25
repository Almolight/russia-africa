import fs from 'fs'

const src = fs.readFileSync('../RussiaAfrica2026_touchpanel/data.js', 'utf8')
const tlMatch = src.match(/const TL = \{([\s\S]*?)\n\};/)
if (!tlMatch) throw new Error('TL not found')
const TL = eval('({' + tlMatch[1] + '})')

const ID_BY_NUM = {
  1: 'food',
  2: 'energy',
  3: 'logistics',
  4: 'finance',
  5: 'info',
  6: 'urban',
  7: 'human',
}

function packBlock(b) {
  return {
    x: b[0],
    y: b[1],
    w: b[2],
    h: b[3],
    ix: b[4],
    iy: b[5],
    delay: b[6],
    kind: b[7],
  }
}

const layouts = {}
for (const [num, layout] of Object.entries(TL)) {
  const id = ID_BY_NUM[Number(num)]
  layouts[id] = {
    lw: layout.lw,
    bg: layout.bg,
    iwL: layout.iwL,
    iwR: layout.iwR,
    img: `/theme/theme_${num}_ru.jpg`,
    L: layout.L.map(packBlock),
    R: layout.R.map(packBlock),
  }
}

const out = `/** Раскладка тематических экранов из touchpanel (TL). */
export type ThemeBlockKind = 'p' | 'k' | 'r' | 'l'

export type ThemeCropBlock = {
  x: number
  y: number
  w: number
  h: number
  ix: number
  iy: number
  delay: number
  kind: ThemeBlockKind
}

export type ThemeLayout = {
  lw: number
  bg: string
  iwL: number
  iwR: number
  img: string
  L: ThemeCropBlock[]
  R: ThemeCropBlock[]
}

export const THEME_LAYOUTS: Record<string, ThemeLayout> = ${JSON.stringify(layouts, null, 2)}

export const THEME_KIND_CLASS: Record<ThemeBlockKind, string> = {
  p: 'ra-blk photo',
  k: 'ra-blk rise',
  r: 'ra-blk rise',
  l: 'ra-blk line',
}
`

fs.writeFileSync('src/panel/themeLayouts.ts', out)
console.log('wrote themeLayouts.ts', Object.keys(layouts).join(', '))
