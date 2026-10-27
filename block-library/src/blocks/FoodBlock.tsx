import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { makeAxisTickPop } from '../motion/AxisTickPop'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { NumberPopIn } from '../motion/NumberPopIn'
import { useChartEnter } from '../motion/useChartEnter'
import { axisLine, plotFoot, tickLine } from './shared/chartAxis'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './FoodBlock.css'
import { TextSwap } from '../motion/TextSwap'
import { useBlockScale } from '../panel/blockScale'

export type FoodSegment = { name: string; value: number; color: string }

export type FoodBlockProps = {
  status?: BlockStatus
  /** Секционный заголовок НАД группой food (PPTX: title_food_water) */
  sectionTitle?: string
  /** Внутренний заголовок, напр. «Основа потребления – маниок» */
  headline: string
  /** Подпись к графику */
  info: string
  countryTotal: number
  africaTotal: number
  countryLabel: string
  africaLabel?: string
  /** Сегменты страны: порядок снизу → вверх (как в PPTX series) */
  segments: FoodSegment[]
  comment: string
  source: string
  africaColor?: string
  commentColor?: string
  /** Верх оси из valAx. Без пропа — шкала Бурунди, 0–3000. */
  yMax?: number
  yTicks?: number[]
  /** Подпись над столбцом, напр. «ккал». */
  totalUnit?: string
  width?: number | string
  height?: number | string
}

type LabelProps = {
  x?: unknown
  y?: unknown
  width?: unknown
  value?: unknown
}

function num(v: unknown): number | undefined {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return undefined
}

function foodTickLines(label: string): string[] {
  return String(label ?? '')
    .replace(/\u00a0/g, ' ')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
}

function makeFoodTick(u: number) {
  const fontSize = Math.max(11, Math.round(15 * u))
  const lineH = Math.round(fontSize * 1.1)
  return function AxisTick({
    x = 0,
    y = 0,
    payload,
    index = 0,
  }: {
    x?: string | number
    y?: string | number
    payload?: { value?: string | number }
    index?: number
  }) {
    const nx = typeof x === 'number' ? x : Number(x) || 0
    const ny = typeof y === 'number' ? y : Number(y) || 0
    const lines = foodTickLines(String(payload?.value ?? ''))
    if (!lines.length) return <g />
    const h = Math.max(lineH * lines.length, Math.round(16 * u))
    const longest = Math.max(...lines.map((l) => l.length), 4)
    const w = Math.max(56, Math.round(longest * fontSize * 0.62 + 8))
    return (
      <foreignObject x={nx - w / 2} y={ny} width={w} height={h} overflow="visible">
        <div
          className="food__axis-tick chart-num-fo"
          style={{ textAlign: 'center', lineHeight: `${lineH}px`, fontSize }}
        >
          {lines.map((line, i) => (
            <div key={i}>
              <NumberPopIn kind="chart" value={line} delayMs={index * 28 + i * 16} />
            </div>
          ))}
        </div>
      </foreignObject>
    )
  }
}

function BarTotalLabel({
  x,
  y,
  width: w,
  value,
  text,
}: LabelProps & { text: number }) {
  const px = num(x) ?? 0
  const py = num(y) ?? 0
  const pw = num(w) ?? 0
  const n = num(value)
  if (n == null || n <= 0) return null
  return (
    <ChartNumberSvg
      x={px + pw / 2}
      y={py - 8}
      value={String(text)}
      className="food__bar-label"
      width={Math.max(36, pw)}
      height={18}
    />
  )
}

export function FoodBlock({
  status = 'draft',
  sectionTitle,
  headline,
  info,
  countryTotal,
  africaTotal,
  countryLabel,
  africaLabel = 'Африка',
  segments,
  comment,
  source,
  africaColor = '#C0D8EC',
  commentColor = '#D9E9F5',
  yMax: yMaxProp,
  yTicks: yTicksProp,
  width = 560,
  height,
}: FoodBlockProps) {
  const stackBottomToTop = segments
  const chartRow = {
    name: countryLabel,
    [africaLabel]: 0,
    ...Object.fromEntries(stackBottomToTop.map((s) => [s.name, s.value])),
  }
  const africaRow = {
    name: africaLabel,
    [africaLabel]: africaTotal,
    ...Object.fromEntries(stackBottomToTop.map((s) => [s.name, 0])),
  }
  const data = [africaRow, chartRow]
  const u = useBlockScale()
  const yMax = yMaxProp ?? 3000
  const yTicks = yTicksProp ?? [0, 500, 1000, 1500, 2000, 2500, 3000]
  const { ref: chartRef, chartClass } = useChartEnter(
    `${countryTotal}|${africaTotal}|${segments.map((s) => s.value).join(',')}`,
  )
  const xTick = useMemo(() => makeFoodTick(u), [u])
  const yTick = useMemo(
    () =>
      makeAxisTickPop({
        fontSize: 15 * u,
        fill: '#111',
        textAnchor: 'end',
        dx: -2,
        height: Math.round(20 * u),
      }),
    [u],
  )

  return (
    <BlockShell id="food" status={status} width={width} height={height} className="food-block">
      <div className="food-root">
        {sectionTitle ? (
          <h2 className="food__section-title"><TextSwap text={sectionTitle} /></h2>
        ) : (
          <div className="food__section-title food__section-title--empty" />
        )}

        <div className="food__main">
          <h3 className="food__headline"><TextSwap text={headline} /></h3>
          <p className="food__info"><TextSwap text={info} /></p>

          <div className="food__chart-row">
            <div className={`food__chart ${chartClass}`} ref={chartRef}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  margin={{ top: 16 * u, right: 4 * u, left: 0, bottom: 2 }}
                  barCategoryGap="18%"
                  barGap={6}
                >
                  <CartesianGrid
                    vertical={false}
                    stroke="#e2e7ec"
                    strokeWidth={1}
                  />
                  <XAxis
                    dataKey="name"
                    interval={0}
                    tick={xTick}
                    height={plotFoot(u)}
                    axisLine={axisLine}
                    tickLine={false}
                    tickMargin={2}
                  />
                  <YAxis
                    domain={[0, yMax]}
                    ticks={yTicks}
                    interval={0}
                    tick={yTick}
                    axisLine={axisLine}
                    tickLine={tickLine}
                    width={40}
                    tickMargin={3}
                  />
                  <Bar
                    dataKey={africaLabel}
                    stackId="kcal"
                    fill={africaColor}
                    maxBarSize={56 * u}
                    isAnimationActive={false}
                  >
                    <LabelList
                      content={(props) => (
                        <BarTotalLabel {...props} text={africaTotal} />
                      )}
                    />
                  </Bar>
                  {stackBottomToTop.map((s, i) => {
                    const isTop = i === stackBottomToTop.length - 1
                    return (
                      <Bar
                        key={s.color + String(s.value)}
                        dataKey={s.name}
                        stackId="kcal"
                        fill={s.color}
                        maxBarSize={56 * u}
                        isAnimationActive={false}
                      >
                        {isTop ? (
                          <LabelList
                            content={(props) => (
                              <BarTotalLabel {...props} text={countryTotal} />
                            )}
                          />
                        ) : null}
                      </Bar>
                    )
                  })}
                </BarChart>
              </ResponsiveContainer>
            </div>

            <ul className="food__legend">
              {[...stackBottomToTop].reverse().map((s, i) => (
                <li key={i}>
                  <i style={{ background: s.color }} />
                  <TextSwap text={s.name} />
                </li>
              ))}
            </ul>
          </div>

          <footer className="food__source"><TextSwap text={source} /></footer>
        </div>

        <aside className="food__comment" style={{ background: commentColor }}>
          <TextSwap text={comment} />
        </aside>
      </div>
    </BlockShell>
  )
}
