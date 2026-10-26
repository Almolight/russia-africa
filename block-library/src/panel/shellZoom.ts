import { useEffect, useState } from 'react'

/** Authored canvas. 4K is exactly twice this. */
export const SHELL_W = 1920
export const SHELL_H = 1080

const SNAP = [1, 2]

export function shellZoom(width: number, height: number) {
  if (width <= 0 || height <= 0) return 1
  const raw = Math.min(width / SHELL_W, height / SHELL_H)
  for (const n of SNAP) {
    if (Math.abs(raw - n) / n > 0.02) continue
    if (SHELL_W * n <= width + 1 && SHELL_H * n <= height + 1) return n
  }
  return raw
}

export function shellOffset(width: number, height: number, zoom: number) {
  return {
    x: Math.max(0, Math.round((width - SHELL_W * zoom) / 2)),
    y: Math.max(0, Math.round((height - SHELL_H * zoom) / 2)),
  }
}

export function shellFrame(width: number, height: number) {
  const zoom = shellZoom(width, height)
  return { zoom, ...shellOffset(width, height, zoom) }
}

export function useShellFrame(el: HTMLElement | null) {
  const [frame, setFrame] = useState(() =>
    shellFrame(
      typeof window === 'undefined' ? SHELL_W : window.innerWidth,
      typeof window === 'undefined' ? SHELL_H : window.innerHeight,
    ),
  )

  useEffect(() => {
    const target = el ?? document.documentElement
    const apply = () => {
      const next = shellFrame(target.clientWidth, target.clientHeight)
      setFrame((prev) =>
        prev.zoom === next.zoom && prev.x === next.x && prev.y === next.y ? prev : next,
      )
    }
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(target)
    return () => ro.disconnect()
  }, [el])

  return frame
}
