import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartNumberSvg } from '../motion/ChartNumber'
import { useChartEnter } from '../motion/useChartEnter'
import { BlockShell, type BlockStatus } from './shared/BlockShell'
import './FoodBlock.css'
import { TextSwap } from '../motion/TextSwap'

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

function BarTotalLabel({
  x,
  y,
  width: w,
  value,
  text,
  unit,
}: LabelProps & { text: number; unit?: string }) {
  const px = num(x) ?? 0
  const py = num(y) ?? 0
  const pw = num(w) ?? 0
  const n = num(value)
  if (n == null || n <= 0) return null
  const label = unit ? `${text} ${unit}` : String(text)
  return (
    <ChartNumberSvg
      x={px + pw / 2}
      y={py - 16}
      value={label}
      className="food__bar-label"
      width={unit ? 96 : 56}
      height={20}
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
  totalUnit = 'ккал',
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
  const yMax = yMaxProp ?? 3000
  const yTicks = yTicksProp ?? [0, 500, 1000, 1500, 2000, 2500, 3000]
  const { ref: chartRef, chartOn, charts, anim } = useChartEnter(
    `${countryTotal}|${africaTotal}|${segments.map((s) => s.value).join(',')}`,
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
            <div className="food__chart" ref={chartRef}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data}
                  margin={{ top: 28, right: 4, left: 0, bottom: 2 }}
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
                    tick={{
                      fontSize: 13,
                      fill: '#111',
                      fontFamily: 'Arial, Helvetica, sans-serif',
                    }}
                    axisLine={{ stroke: '#111', strokeWidth: 1 }}
                    tickLine={false}
                    tickMargin={6}
                  />
                  <YAxis
                    domain={[0, yMax]}
                    ticks={yTicks}
                    interval={0}
                    tick={{
                      fontSize: 13,
                      fill: '#111',
                      fontFamily: 'Arial, Helvetica, sans-serif',
                    }}
                    axisLine={{ stroke: '#111', strokeWidth: 1 }}
                    tickLine={{ stroke: '#111', strokeWidth: 1 }}
                    width={42}
                    tickMargin={3}
                    tickFormatter={(v) => String(v)}
                  />
                  {chartOn || !charts ? (
                    <>
                      <Bar
                        dataKey={africaLabel}
                        stackId="kcal"
                        fill={africaColor}
                        maxBarSize={72}
                        {...anim}
                      >
                        <LabelList
                          content={(props) => (
                            <BarTotalLabel {...props} text={africaTotal} unit={totalUnit} />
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
                            maxBarSize={72}
                            {...anim}
                          >
                            {isTop ? (
                              <LabelList
                                content={(props) => (
                                  <BarTotalLabel {...props} text={countryTotal} unit={totalUnit} />
                                )}
                              />
                            ) : null}
                          </Bar>
                        )
                      })}
                    </>
                  ) : null}
                </BarChart>
              </ResponsiveContainer>
            </div>

            <ul className="food__legend">
              {[...stackBottomToTop].reverse().map((s) => (
                <li key={s.color + String(s.value)}>
                  <i style={{ background: s.color }} />
                  {s.name}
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
