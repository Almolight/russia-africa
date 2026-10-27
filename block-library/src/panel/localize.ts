import type { Lang } from './types'

/** Plain string or {ru,en,fr} from deck.json i18n merge. */
export type LString = string | { ru: string; en?: string; fr?: string }

const COLORISH =
  /^(color|fill|barColor|highlightColor|commentColor|africaColor|medianColor|pavedColor|unpavedColor|labelColor|src|theme|key|id|type|flag)$/i

export function isLString(value: unknown): value is { ru: string; en?: string; fr?: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const keys = Object.keys(value)
  return keys.includes('ru') && keys.every((k) => k === 'ru' || k === 'en' || k === 'fr')
}

export function t(value: unknown, lang: Lang, fallback = ''): string {
  if (value == null) return fallback
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (isLString(value)) {
    return value[lang] ?? value.ru ?? value.en ?? value.fr ?? fallback
  }
  return fallback
}

/** «Источник» → «Источники», если после двоеточия несколько организаций. */
export function formatSourceLine(text: string): string {
  if (!text) return text
  const head = text.match(/^(Источник|Source)(\s*:)([\s\S]*)$/i)
  if (!head) return text
  const body = head[3].replace(/^\s+/, '')
  if (/\bet al\.?/i.test(body) || /World Population Prospects/i.test(body)) return text
  const orgs = body
    .split(',')
    .map((p) => p.replace(/\u00a0/g, ' ').trim())
    .filter((p) => p && !/^(en\s+)?(19|20)\d{2}(\s*г\.?)?$/i.test(p))
  if (orgs.length < 2) return text
  if (/^Источник$/i.test(head[1])) return text.replace(/^Источник/, 'Источники')
  if (/^Source$/i.test(head[1])) return text.replace(/^Source/i, head[1][0] === 'S' ? 'Sources' : 'sources')
  return text
}

function sourceKey(key?: string) {
  return !!key && /^source/i.test(key)
}

/** Resolve all LString leaves for the active language; leave numbers/colors intact. */
export function localizeDeep<T>(value: T, lang: Lang, key?: string): T {
  if (key && COLORISH.test(key)) return value
  if (isLString(value)) {
    const s = t(value, lang)
    return (sourceKey(key) ? formatSourceLine(s) : s) as T
  }
  if (Array.isArray(value)) {
    return value.map((item) => localizeDeep(item, lang)) as T
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = localizeDeep(v, lang, k)
    }
    return out as T
  }
  if (typeof value === 'string' && sourceKey(key)) return formatSourceLine(value) as T
  return value
}
