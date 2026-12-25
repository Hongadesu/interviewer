import { useCallback, useRef } from 'react'
import { useFocusFallback } from '@/lib/use-focus-fallback'

interface RowPosition {
  section: HTMLElement
  rowId: number
  index: number
}

export interface RowFocus {
  /** Call before an action that may remove the row from its section. */
  remember: (section: HTMLElement | null, rowId: number) => void
  /** If focus is lost, returns it to the row, or to the one that took its place. */
  restore: () => void
}

export function useRowFocus(): RowFocus {
  const position = useRef<RowPosition | null>(null)
  const restoreFocus = useFocusFallback()

  const remember = useCallback((section: HTMLElement | null, rowId: number) => {
    if (!section) return
    const index = findRows(section).findIndex((row) => row.dataset.rowId === String(rowId))
    position.current = { section, rowId, index }
  }, [])

  const restore = useCallback(
    () => restoreFocus(() => position.current && findTarget(position.current)),
    [restoreFocus]
  )

  return { remember, restore }
}

function findRows(section: HTMLElement): HTMLElement[] {
  return [...section.querySelectorAll<HTMLElement>('[data-row-id]')]
}

function findTarget({ section, rowId, index }: RowPosition): HTMLElement | null {
  const rows = findRows(section)
  const row =
    rows.find((item) => item.dataset.rowId === String(rowId)) ?? rows[index] ?? rows.at(-1)
  return (row ?? section).querySelector<HTMLElement>(row ? 'button' : 'h2')
}
