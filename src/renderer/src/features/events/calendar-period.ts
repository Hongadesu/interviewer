import { parseLocalDate, toLocalDate } from '@shared/local-date'

export const CALENDAR_VIEWS = ['month', 'week'] as const
export type CalendarView = (typeof CALENDAR_VIEWS)[number]

/** Moves a `YYYY-MM-DD` date by whole periods; months always land on their first day. */
export function shiftPeriod(date: string, view: CalendarView, offset: number): string {
  const current = parseLocalDate(date)
  if (view === 'month') current.setMonth(current.getMonth() + offset, 1)
  else current.setDate(current.getDate() + offset * 7)
  return toLocalDate(current)
}

export function formatPeriod(date: string, view: CalendarView): string {
  const start = parseLocalDate(date)
  if (view === 'month') return `${start.getFullYear()}年${start.getMonth() + 1}月`

  // Weeks start on Monday.
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
  const end = new Date(start)
  end.setDate(end.getDate() + 6)

  const isSameYear = start.getFullYear() === end.getFullYear()
  const isSameMonth = isSameYear && start.getMonth() === end.getMonth()
  const endText = [
    !isSameYear && `${end.getFullYear()}年`,
    !isSameMonth && `${end.getMonth() + 1}月`,
    `${end.getDate()}日`
  ]
  return `${start.getFullYear()}年${start.getMonth() + 1}月${start.getDate()}日–${endText.filter(Boolean).join('')}`
}
