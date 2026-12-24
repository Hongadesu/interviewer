import { describe, expect, it } from 'vitest'
import { formatPeriod, shiftPeriod } from './calendar-period'

describe('shiftPeriod', () => {
  it('should land on the first day of the adjacent month when the view is month', () => {
    expect(shiftPeriod('2027-01-31', 'month', 1)).toBe('2027-02-01')
    expect(shiftPeriod('2027-01-31', 'month', -1)).toBe('2026-12-01')
  })

  it('should move by seven days when the view is week', () => {
    expect(shiftPeriod('2026-12-28', 'week', 1)).toBe('2027-01-04')
    expect(shiftPeriod('2027-01-04', 'week', -1)).toBe('2026-12-28')
  })
})

describe('formatPeriod', () => {
  it('should show the year and month when the view is month', () => {
    expect(formatPeriod('2026-12-24', 'month')).toBe('2026年12月')
  })

  it.each([
    ['2026-12-21', '2026年12月21日–27日'],
    ['2026-12-27', '2026年12月21日–27日'],
    ['2026-12-01', '2026年11月30日–12月6日'],
    ['2027-01-01', '2026年12月28日–2027年1月3日']
  ])('given the week view, when the date is %s, then the range starts on Monday', (date, text) => {
    expect(formatPeriod(date, 'week')).toBe(text)
  })
})
