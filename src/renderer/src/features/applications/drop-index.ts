export interface CardBounds {
  id: number
  top: number
  height: number
}

/** Returns the position among the other cards, so the dragged card itself is not counted. */
export function getDropIndex(cards: CardBounds[], draggedId: number, pointerY: number): number {
  return cards.filter(({ id, top, height }) => id !== draggedId && top + height / 2 < pointerY)
    .length
}

export interface DropIndicator {
  id: number
  edge: 'top' | 'bottom'
}

/** Returns `null` when dropping would not change the order. */
export function getDropIndicator(
  ids: number[],
  draggedId: number,
  index: number
): DropIndicator | null {
  if (ids.indexOf(draggedId) === index) return null

  const others = ids.filter((id) => id !== draggedId)
  if (others.length === 0) return null
  return index < others.length
    ? { id: others[index], edge: 'top' }
    : { id: others[others.length - 1], edge: 'bottom' }
}
