import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { MOTION_TEXT_SWAP } from '../motion/enabled'
import type { Lang } from './types'
import raw from './themeScenes.json'
import './themeSlide.css'

type Crop = { l: number; t: number; r: number; b: number }
type Box = { x: number; y: number; w: number; h: number }
type Run = { t: string; pt: number; color: string; b?: boolean; i?: boolean; spc?: number }
type Para = {
  align: 'left' | 'center' | 'right' | 'justify'
  lh: number
  marL: number
  indent: number
  beforePt?: number
  afterPt?: number
  bullet?: string
  runs: Run[]
}
type LineStyle = { color: string; pt: number; head?: string; tail?: string }

type SceneNode = {
  id: string
  geom: 'rect' | 'roundRect' | 'ellipse' | 'line' | 'picture'
  kind: 'bg' | 'photo' | 'line' | 'rise'
  radius?: number
  fill?: string | null
  line?: LineStyle | null
  rot?: number
  anchor?: 't' | 'ctr' | 'b'
  pad?: [number, number, number, number]
  crop?: Crop
  src?: Partial<Record<Lang, string>>
  box: Partial<Record<Lang, Box>> & { ru: Box }
  paras?: Partial<Record<Lang, Para[]>>
}

type ThemeFrame = {
  mode: 'split' | 'full'
  lw: number
  split: number
  pxL: number
  pxR: number
  dx: number
  dy: number
  bg: string
}

export type ThemeScene = {
  frame: ThemeFrame
  nodes: SceneNode[]
}

export const THEME_SCENES = raw as Record<string, ThemeScene>

type Place = { x: number; y: number; w: number; h: number; px: number; right: boolean }

function boxOf(node: SceneNode, lang: Lang): Box {
  return node.box[lang] ?? node.box.ru
}

function placeOf(node: SceneNode, frame: ThemeFrame, lang: Lang): Place {
  const box = boxOf(node, lang)
  const ru = node.box.ru
  const right = frame.mode === 'full' || ru.x + ru.w / 2 >= frame.split
  const px = right ? frame.pxR : frame.pxL
  const dx = right ? frame.dx : 0
  const dy = right ? frame.dy : 0
  return {
    x: box.x * px + dx,
    y: box.y * px + dy,
    w: box.w * px,
    h: box.h * px,
    px,
    right,
  }
}

function delaysOf(nodes: SceneNode[], frame: ThemeFrame) {
  const left: SceneNode[] = []
  const right: SceneNode[] = []
  for (const node of nodes) {
    if (node.kind === 'bg') continue
    const ru = node.box.ru
    const onRight = frame.mode === 'full' || ru.x + ru.w / 2 >= frame.split
    ;(onRight ? right : left).push(node)
  }
  const byPos = (a: SceneNode, b: SceneNode) =>
    a.box.ru.y - b.box.ru.y || a.box.ru.x - b.box.ru.x
  left.sort(byPos)
  right.sort(byPos)
  const map = new Map<string, number>()
  let step = 0
  for (const node of left) {
    if (node.kind === 'photo') map.set(node.id, 0)
    else {
      map.set(node.id, 250 + step * 120)
      step += 1
    }
  }
  right.forEach((node, i) => map.set(node.id, 180 + i * 55))
  return map
}

function reduceMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function swapDurMs() {
  if (typeof window === 'undefined') return 150
  const rawDur = getComputedStyle(document.documentElement).getPropertyValue('--text-swap-dur').trim()
  if (rawDur.endsWith('ms')) return Number.parseFloat(rawDur) || 150
  if (rawDur.endsWith('s')) return (Number.parseFloat(rawDur) || 0.15) * 1000
  return 150
}

/** Смена языка внутри уже всплывшего блока — сам блок не перемонтируется. */
function RichSwap({ token, children }: { token: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(token)
  const pending = useRef(children)
  const frozen = useRef(children)
  pending.current = children
  if (token === shown) frozen.current = children

  useEffect(() => {
    if (token === shown) return
    const el = ref.current
    if (!MOTION_TEXT_SWAP || !el || reduceMotion()) {
      setShown(token)
      return
    }
    let raf = 0
    el.classList.add('is-exit')
    const timer = window.setTimeout(() => {
      frozen.current = pending.current
      setShown(token)
      el.classList.remove('is-exit')
      el.classList.add('is-enter-start')
      void el.offsetHeight
      raf = requestAnimationFrame(() => el.classList.remove('is-enter-start'))
    }, swapDurMs())
    return () => {
      window.clearTimeout(timer)
      cancelAnimationFrame(raf)
      el.classList.remove('is-exit', 'is-enter-start')
    }
  }, [token, shown])

  return (
    <div ref={ref} className="t-text-swap th-swap">
      {token === shown ? children : frozen.current}
    </div>
  )
}

function CropImg({ src, crop }: { src: string; crop?: Crop }) {
  const l = crop?.l ?? 0
  const t = crop?.t ?? 0
  const r = crop?.r ?? 0
  const b = crop?.b ?? 0
  const w = 1 - l - r
  const h = 1 - t - b
  if (w <= 0.02 || h <= 0.02) {
    return <img src={src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  }
  return (
    <img
      className="th-crop"
      src={src}
      alt=""
      draggable={false}
      style={{
        width: `${(1 / w) * 100}%`,
        height: `${(1 / h) * 100}%`,
        left: `${(-l / w) * 100}%`,
        top: `${(-t / h) * 100}%`,
      }}
    />
  )
}

function radiusPx(node: SceneNode, p: Place) {
  if (node.geom === 'ellipse') return Math.min(p.w, p.h) / 2
  if (node.geom === 'roundRect') return (node.radius ?? 0.16667) * Math.min(p.w, p.h)
  return 0
}

function Paras({ paras, px }: { paras: Para[]; px: number }) {
  return paras.map((para, i) => {
    const hang = para.bullet ? para.marL * px : 0
    const ink = para.runs.find((run) => run.t.trim())
    // PPT line spacing is a percentage of the font's single spacing (~1.2em for Arial), not of the em square.
    const style: CSSProperties = {
      textAlign: para.align,
      lineHeight: para.lh > 3 ? `${(para.lh * px) / 72}px` : para.lh * 1.2,
      paddingLeft: hang,
      marginTop: para.beforePt ? (para.beforePt * px) / 72 : 0,
      marginBottom: para.afterPt ? (para.afterPt * px) / 72 : 0,
      color: ink?.color,
      fontSize: ink ? (ink.pt * px) / 72 : undefined,
      ['--hang' as string]: `${hang}px`,
    }
    return (
      <p key={i} className="th-p" style={style} data-bu={para.bullet || undefined}>
        {para.runs.map((run, k) => (
          <span
            key={k}
            className="th-run"
            style={{
              fontSize: (run.pt * px) / 72,
              fontWeight: run.b ? 700 : 400,
              fontStyle: run.i ? 'italic' : 'normal',
              color: run.color,
              letterSpacing: run.spc ? `${(run.spc * px) / 72}px` : undefined,
            }}
          >
            {run.t}
          </span>
        ))}
      </p>
    )
  })
}

function ThemeLine({
  node,
  p,
  delay,
  z,
}: {
  node: SceneNode
  p: Place
  delay: number
  z: number
}) {
  const line = node.line
  const color = line?.color ?? '#987A40'
  const vertical = node.box.ru.w < 0.04 && node.box.ru.h > 0.15
  const stroke = ((line?.pt ?? 0.75) * p.px) / 72
  // PPT small diamond is ~4.5× the stroke and sits on the endpoint. A rotated
  // square is clipped by overflow into a circle, so the diamond is inscribed.
  const capSize = (kind?: string) => (kind === 'diamond' || kind === 'triangle' ? Math.max(4, stroke * 4.5) : 0)
  const d0 = capSize(line?.head)
  const d1 = capSize(line?.tail)
  const style: CSSProperties = vertical
    ? {
        left: p.x - Math.max(d0, d1, stroke) / 2,
        top: p.y - d0 / 2,
        width: Math.max(d0, d1, stroke),
        height: p.h + (d0 + d1) / 2,
        zIndex: z,
        color,
        overflow: 'visible',
        animationDelay: `${delay}ms`,
      }
    : {
        left: p.x - d0 / 2,
        top: p.y - Math.max(d0, d1, stroke) / 2,
        width: p.w + (d0 + d1) / 2,
        height: Math.max(d0, d1, stroke),
        zIndex: z,
        color,
        overflow: 'visible',
        animationDelay: `${delay}ms`,
      }
  const cap = (kind: string | undefined, edge: 'l' | 'r' | 't' | 'b', size: number): CSSProperties | null => {
    if (!kind || size <= 0) return null
    const base: CSSProperties = {
      position: 'absolute',
      width: size,
      height: size,
      background: color,
      clipPath:
        kind === 'triangle'
          ? edge === 'l'
            ? 'polygon(100% 0, 0 50%, 100% 100%)'
            : edge === 'r'
              ? 'polygon(0 0, 100% 50%, 0 100%)'
              : edge === 't'
                ? 'polygon(0 100%, 50% 0, 100% 100%)'
                : 'polygon(0 0, 50% 100%, 100% 0)'
          : 'polygon(50% 0, 100% 50%, 50% 100%, 0 50%)',
    }
    if (edge === 'l') return { ...base, left: 0, top: '50%', transform: 'translateY(-50%)' }
    if (edge === 'r') return { ...base, right: 0, top: '50%', transform: 'translateY(-50%)' }
    if (edge === 't') return { ...base, top: 0, left: '50%', transform: 'translateX(-50%)' }
    return { ...base, bottom: 0, left: '50%', transform: 'translateX(-50%)' }
  }
  const start = cap(line?.head, vertical ? 't' : 'l', d0)
  const end = cap(line?.tail, vertical ? 'b' : 'r', d1)
  return (
    <div className="ra-blk line" style={style}>
      {start ? <i style={start} /> : null}
      <i
        style={
          vertical
            ? {
                position: 'absolute',
                top: d0 / 2,
                bottom: d1 / 2,
                left: '50%',
                width: stroke,
                transform: 'translateX(-50%)',
                background: color,
              }
            : {
                position: 'absolute',
                left: d0 / 2,
                right: d1 / 2,
                top: '50%',
                height: stroke,
                transform: 'translateY(-50%)',
                background: color,
              }
        }
      />
      {end ? <i style={end} /> : null}
    </div>
  )
}

function ThemeNode({
  node,
  lang,
  frame,
  delay,
  z,
}: {
  node: SceneNode
  lang: Lang
  frame: ThemeFrame
  delay: number
  z: number
}) {
  const p = placeOf(node, frame, lang)
  if (node.kind === 'line' || node.geom === 'line') {
    return <ThemeLine node={node} p={p} delay={delay} z={z} />
  }
  const src = node.src?.[lang] ?? node.src?.ru
  const paras = node.paras?.[lang] ?? node.paras?.ru
  const pos: CSSProperties = {
    left: p.x,
    top: p.y,
    width: p.w,
    height: p.h,
    zIndex: z,
    animationDelay: `${delay}ms`,
  }
  if (node.kind === 'bg') {
    return <div className="th-bg" style={{ ...pos, background: node.fill ?? frame.bg }} />
  }
  if (node.kind === 'photo' && src) {
    return (
      <div className="ra-blk photo th-photo" style={pos}>
        <CropImg src={src} crop={node.crop} />
      </div>
    )
  }
  const rad = radiusPx(node, p)
  return (
    <div
      className={`ra-blk rise th-rise${src ? ' th-pic' : ''}`}
      style={{
        ...pos,
        background: node.fill || undefined,
        borderRadius: rad || undefined,
        overflow: node.fill || src ? 'hidden' : 'visible',
        border: node.line ? `${(node.line.pt * p.px) / 72}px solid ${node.line.color}` : undefined,
      }}
    >
      {src ? <CropImg src={src} crop={node.crop} /> : null}
      {paras && paras.length > 0 ? (
        <div className={`th-body is-${node.anchor ?? 't'}`} style={padStyle(node, p.px)}>
          <RichSwap token={lang}>
            <Paras paras={paras} px={p.px} />
          </RichSwap>
        </div>
      ) : null}
    </div>
  )
}

function padStyle(node: SceneNode, px: number): CSSProperties {
  const pad = node.pad ?? [0.05, 0.1, 0.05, 0.1]
  return {
    paddingTop: pad[0] * px,
    paddingRight: pad[1] * px,
    paddingBottom: pad[2] * px,
    paddingLeft: pad[3] * px,
  }
}

export function ThemeSlide({ scene, lang }: { scene: ThemeScene; lang: Lang }) {
  const { frame, nodes } = scene
  const delays = useMemo(() => delaysOf(nodes, frame), [nodes, frame])
  const left = frame.mode === 'split'
  return (
    <div className="th-stage">
      {left ? (
        <div className="th-col" style={{ width: frame.lw, background: frame.bg }}>
          {nodes.map((node, i) =>
            placeOf(node, frame, 'ru').right ? null : (
              <ThemeNode
                key={node.id}
                node={node}
                lang={lang}
                frame={frame}
                delay={delays.get(node.id) ?? 0}
                z={i + 1}
              />
            ),
          )}
        </div>
      ) : null}
      {left ? (
        <img className="ra-strip" src="/brand/strip_vertical.png" alt="" aria-hidden="true" style={{ left: frame.lw }} />
      ) : null}
      {nodes.map((node, i) =>
        left && !placeOf(node, frame, 'ru').right ? null : (
          <ThemeNode
            key={node.id}
            node={node}
            lang={lang}
            frame={frame}
            delay={delays.get(node.id) ?? 0}
            z={i + 1}
          />
        ),
      )}
    </div>
  )
}
