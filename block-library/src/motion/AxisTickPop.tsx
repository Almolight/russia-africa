import type { CSSProperties } from 'react'
import { ChartNumberSvg } from './ChartNumber'

export type AxisTickPopProps = {
  x?: number
  y?: number
  payload?: { value?: string | number }
  index?: number
  fill?: string
  fontSize?: number
  fontFamily?: string
  textAnchor?: 'start' | 'middle' | 'end'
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

/** Recharts tick with NumberPopIn (same timing as chart value labels). */
export function AxisTickPop({
  x = 0,
  y = 0,
  payload,
  index = 0,
  fill = '#111',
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
      x={x + dx}
      y={y + dy}
      value={text}
      delayMs={index * staggerMs}
      width={w}
      height={height}
      textAnchor={textAnchor}
      className={className}
      style={style}
    />
  )

  if (!angle) return body
  return <g transform={`rotate(${angle}, ${x}, ${y})`}>{body}</g>
}

/** Factory for Recharts `tick={...}` with scaled font. */
export function makeAxisTickPop(
  opts: Omit<AxisTickPopProps, 'x' | 'y' | 'payload' | 'index'>,
) {
  return function Tick(props: AxisTickPopProps) {
    return <AxisTickPop {...opts} {...props} />
  }
}
