import { describe, expect, it } from 'vitest'
import { daysSince } from './days-since'

describe('daysSince', () => {
  const now = new Date(2026, 11, 24, 0, 30)

  it('should return zero when the timestamp is on the same day', () => {
    expect(daysSince(new Date(2026, 11, 24, 0, 5).toISOString(), now)).toBe(0)
  })

  it('should count one day when midnight has passed within an hour', () => {
    expect(daysSince(new Date(2026, 11, 23, 23, 50).toISOString(), now)).toBe(1)
  })

  it('should not return a negative number when the timestamp is in the future', () => {
    expect(daysSince(new Date(2026, 11, 26).toISOString(), now)).toBe(0)
  })
})
