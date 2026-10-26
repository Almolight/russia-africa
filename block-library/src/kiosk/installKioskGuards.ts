/**
 * Browser-level kiosk guards (zoom, pinch, context menu, multi-touch).
 * Call once at app entry. All listeners use { passive: false }.
 * Custom pointer-drag still works — we do not block single-finger pointer events.
 */

const PASSIVE_FALSE: AddEventListenerOptions = { passive: false, capture: true }

const ZOOM_KEYS = new Set(['+', '-', '=', '_', '0'])

function blockCtrlWheel(e: WheelEvent) {
  if (e.ctrlKey || e.metaKey) e.preventDefault()
}

function blockCtrlZoomKeys(e: KeyboardEvent) {
  if (!(e.ctrlKey || e.metaKey)) return
  if (ZOOM_KEYS.has(e.key)) e.preventDefault()
}

function blockGesture(e: Event) {
  e.preventDefault()
}

function blockMultiTouchMove(e: TouchEvent) {
  if (e.touches.length > 1) e.preventDefault()
}

function blockContextMenu(e: Event) {
  e.preventDefault()
}

function blockNativeDrag(e: DragEvent) {
  e.preventDefault()
}

export function installKioskGuards(): void {
  if (typeof window === 'undefined') return
  const w = window as Window & {
    __raKioskGuards?: boolean
  }
  if (w.__raKioskGuards) return
  w.__raKioskGuards = true

  window.addEventListener('wheel', blockCtrlWheel, PASSIVE_FALSE)
  window.addEventListener('keydown', blockCtrlZoomKeys, PASSIVE_FALSE)

  // Safari pinch
  document.addEventListener('gesturestart', blockGesture, PASSIVE_FALSE)
  document.addEventListener('gesturechange', blockGesture, PASSIVE_FALSE)
  document.addEventListener('gestureend', blockGesture, PASSIVE_FALSE)

  document.addEventListener('touchmove', blockMultiTouchMove, PASSIVE_FALSE)
  document.addEventListener('contextmenu', blockContextMenu, PASSIVE_FALSE)
  document.addEventListener('dragstart', blockNativeDrag, PASSIVE_FALSE)
}
