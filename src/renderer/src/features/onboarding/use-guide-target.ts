import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

const COVER_SELECTOR = '[role="dialog"], [role="alertdialog"], [role="menu"]'

export interface GuideTarget {
  element: Element | null
  /** Whether a dialog, a menu, or a dragged card needs the space. */
  isCovered: boolean
}

/** Finds an element of another feature, and follows it as the page changes. */
export function useGuideTarget(selector: string | null): GuideTarget {
  const findElement = useCallback(
    () => (selector ? document.querySelector(selector) : null),
    [selector]
  )
  const element = useSyncExternalStore(observePage, findElement)
  const hasCover = useSyncExternalStore(observePage, findCover)
  const isDragging = useIsDragging()

  return { element, isCovered: hasCover || isDragging }
}

function observePage(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(document.body, { childList: true, subtree: true })
  return () => observer.disconnect()
}

function findCover(): boolean {
  return document.querySelector(COVER_SELECTOR) !== null
}

function useIsDragging(): boolean {
  const [isDragging, setIsDragging] = useState(false)

  useEffect(() => {
    const start = (): void => setIsDragging(true)
    const end = (): void => setIsDragging(false)
    window.addEventListener('dragstart', start)
    // Dropping may remove the dragged element, which then cannot report the end.
    window.addEventListener('drop', end, true)
    window.addEventListener('dragend', end, true)
    return () => {
      window.removeEventListener('dragstart', start)
      window.removeEventListener('drop', end, true)
      window.removeEventListener('dragend', end, true)
    }
  }, [])

  return isDragging
}
