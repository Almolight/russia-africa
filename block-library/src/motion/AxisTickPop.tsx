import type { CSSProperties } from 'react'
import { ChartNumberSvg } from './ChartNumber'

export type AxisTickPopProps = {
  /** Recharts may pass string | number */
  x?: string | number
  y?: string | number
  payload?: { value?: string | number }
  index?: number
  fill?: string
  fontSize?: number
  fontFamily?: string
  /** Recharts TextAnchor includes "inherit" */
  textAnchor?: string
  dx?: number
  dy?: number
  /** Degrees, around (x, y). */
  angle?: number
  formatter?: (v: string | number | undefined) => string
  width?: number
  height?: number
  className?: string
  /** Extra stagger between ticks */
  staggerMs?: number
}

function num(v: string | number | undefined, fallback = 0): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return fallback
}

function anchor(
  v: string | undefined,
): 'start' | 'middle' | 'end' {
  if (v === 'start' || v === 'end' || v === 'middle') return v
  return 'middle'
}

/** Recharts tick with NumberPopIn (same timing as chart value labels). */
export function AxisTickPop({
  x,
  y,
  payload,
  index = 0,
  fill = '#000',
  fontSize = 13,
  fontFamily = 'Arial, Helvetica, sans-serif',
  textAnchor = 'middle',
  dx = 0,
  dy = 0,
  angle = 0,
  formatter,
  width,
  height = 20,
  className = 'axis-tick-pop',
  staggerMs = 28,
}: AxisTickPopProps) {
  const nx = num(x)
  const ny = num(y)
  const raw = payload?.value
  const text = formatter ? formatter(raw) : String(raw ?? '')
  if (!text) return <g />

  const w = width ?? Math.max(32, Math.ceil(text.length * fontSize * 0.62) + 10)
  const style: CSSProperties = {
    color: fill,
    fontSize,
    fontFamily,
    fontWeight: 400,
  }

  const body = (
    <ChartNumberSvg
      x={nx + dx}
      y={ny + dy}
      value={text}
      delayMs={index * staggerMs}
      width={w}
      height={height}
      textAnchor={anchor(textAnchor)}
      className={className}
      style={style}
    />
  )

  if (!angle) return body
  return <g transform={`rotate(${angle}, ${nx}, ${ny})`}>{body}</g>
}

/** Factory for Recharts `tick={...}` with scaled font. */
// Recharts TickProp generics are stricter than our props; `any` keeps call sites clean.
export function makeAxisTickPop(
  opts: Omit<AxisTickPopProps, 'x' | 'y' | 'payload' | 'index'>,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  return function Tick(props: AxisTickPopProps) {
    // Recharts tick props include fill="#666" — не давать ему перебить цвет оси.
    const { fill: _rechartsFill, ...rest } = props
    return <AxisTickPop fill="#000" {...rest} {...opts} />
  }
}
