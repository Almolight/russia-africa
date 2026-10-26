import type { CSSProperties } from 'react'
import { NumberPopIn } from './NumberPopIn'

type SvgProps = {
  value: string
  className?: string
  delayMs?: number
  x: number
  y: number
  width?: number
  height?: number
  textAnchor?: 'start' | 'middle' | 'end'
  style?: CSSProperties
}

/** Number pop-in внутри SVG (recharts LabelList / pie labels / axis ticks). */
export function ChartNumberSvg({
  value,
  className,
  delayMs = 0,
  x,
  y,
  width = 56,
  height = 22,
  textAnchor = 'middle',
  style,
}: SvgProps) {
  const foX = textAnchor === 'end' ? x - width : textAnchor === 'start' ? x : x - width / 2
  const foY = y - height / 2
  const justify =
    textAnchor === 'end' ? 'flex-end' : textAnchor === 'start' ? 'flex-start' : 'center'

  return (
    <foreignObject x={foX} y={foY} width={width} height={height} overflow="visible">
      <div
        className="chart-num-fo"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: justify,
          width: '100%',
          height: '100%',
          lineHeight: 1,
          ...style,
        }}
      >
        <NumberPopIn value={value} className={className} delayMs={delayMs} kind="chart" />
      </div>
    </foreignObject>
  )
}
