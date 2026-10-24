import { createContext, useContext } from 'react'

/** false = entrance уже был, без повторных rise/grow/pop-in */
export const SlideMotionContext = createContext(true)

export function useSlideMotionPlay() {
  return useContext(SlideMotionContext)
}
