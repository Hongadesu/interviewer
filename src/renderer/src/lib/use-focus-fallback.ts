import { useCallback, useEffect, useRef } from 'react'

const CHECK_INTERVAL_MS = 50
const TIMEOUT_MS = 1000

/** Closing a nested dialog may return focus to content hidden behind the one still open. */
function isFocusLost(): boolean {
  const { activeElement, body } = document
  return (
    !activeElement ||
    activeElement === body ||
    activeElement.closest('[inert], [aria-hidden="true"]') !== null
  )
}

/**
 * Returns a function to call after an action that may remove the focused control.
 * If focus is lost shortly afterwards, it moves to the given element.
 */
export function useFocusFallback(): (getTarget: () => HTMLElement | null | undefined) => void {
  const timer = useRef<ReturnType<typeof setInterval>>(undefined)
  useEffect(() => () => clearInterval(timer.current), [])

  return useCallback((getTarget) => {
    // Refetching and closing animations remove the control at an unknown moment.
    const deadline = Date.now() + TIMEOUT_MS
    clearInterval(timer.current)
    timer.current = setInterval(() => {
      const isLost = isFocusLost()
      if (isLost) getTarget()?.focus()
      if (isLost || Date.now() > deadline) clearInterval(timer.current)
    }, CHECK_INTERVAL_MS)
  }, [])
}
