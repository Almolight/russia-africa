import { createContext, useContext, type ReactNode } from 'react'

/** Доля родного макета блока к ячейке. 1 — текст уже в пикселях экрана. */
const BlockScaleContext = createContext(1)

export function BlockScaleProvider({ scale, children }: { scale: number; children: ReactNode }) {
  return <BlockScaleContext.Provider value={scale}>{children}</BlockScaleContext.Provider>
}

export function useBlockScale() {
  return useContext(BlockScaleContext)
}
