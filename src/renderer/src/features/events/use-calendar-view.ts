import { useState } from 'react'
import { CALENDAR_VIEWS, type CalendarView } from './calendar-period'

const STORAGE_KEY = 'calendar-view'

/** Remembers the last used view across restarts. */
export function useCalendarView(): [view: CalendarView, change: (view: CalendarView) => void] {
  const [view, setView] = useState(
    () => CALENDAR_VIEWS.find((item) => item === localStorage.getItem(STORAGE_KEY)) ?? 'month'
  )

  function change(next: CalendarView): void {
    setView(next)
    localStorage.setItem(STORAGE_KEY, next)
  }

  return [view, change]
}
