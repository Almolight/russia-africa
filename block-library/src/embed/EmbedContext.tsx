import { createContext, useContext, type ReactNode } from 'react'

const EmbedContext = createContext(false)

export function EmbedProvider({ children }: { children: ReactNode }) {
  return <EmbedContext.Provider value={true}>{children}</EmbedContext.Provider>
}

export function useEmbed() {
  return useContext(EmbedContext)
}
