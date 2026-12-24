import { describe, expect, it } from 'vitest'
import { getDropIndex, getDropIndicator } from './drop-index'

describe('getDropIndex', () => {
  const cards = [
    { id: 1, top: 0, height: 100 },
    { id: 2, top: 110, height: 100 },
    { id: 3, top: 220, height: 100 }
  ]

  it.each([
    [10, 0],
    [60, 1],
    [105, 1],
    [170, 2],
    [900, 3]
  ])(
    'given a card from another column, when the pointer is at %i, then it returns %i',
    (y, index) => {
      expect(getDropIndex(cards, 99, y)).toBe(index)
    }
  )

  it('should not count the dragged card when it belongs to the same column', () => {
    expect(getDropIndex(cards, 1, 170)).toBe(1)
    expect(getDropIndex(cards, 1, 900)).toBe(2)
  })
})

describe('getDropIndicator', () => {
  it.each([
    [99, 0, { id: 1, edge: 'top' }],
    [99, 3, { id: 3, edge: 'bottom' }],
    [1, 1, { id: 3, edge: 'top' }],
    [1, 2, { id: 3, edge: 'bottom' }],
    [3, 0, { id: 1, edge: 'top' }]
  ])('given dragged card %i, when the index is %i, then it returns %o', (id, index, expected) => {
    expect(getDropIndicator([1, 2, 3], id, index)).toEqual(expected)
  })

  it('should return null when the order would not change', () => {
    expect(getDropIndicator([1, 2, 3], 2, 1)).toBeNull()
  })

  it('should return null when the column has no other cards', () => {
    expect(getDropIndicator([], 99, 0)).toBeNull()
  })
})
