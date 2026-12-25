import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { isLocalDate } from '@shared/local-date'
import { CALENDAR_VIEWS, type CalendarView } from './calendar-period'

const DATE_PARAM = 'date'
const VIEW_PARAM = 'view'
const STORAGE_KEY = 'calendar-view'

export interface CalendarPosition {
  view: CalendarView
  /** Any date within the shown period, `YYYY-MM-DD`. */
  date: string
}

/**
 * Keeps the date in the address so that other pages can link to a day.
 * Such a link may also set the view, which does not replace the one the user chose last.
 */
export function useCalendarPosition(
  today: string
): [position: CalendarPosition, change: (changes: Partial<CalendarPosition>) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const [chosenView, setChosenView] = useState(() => parseView(localStorage.getItem(STORAGE_KEY)))
  const date = searchParams.get(DATE_PARAM)

  // Changes both at once, because consecutive updates of the address would overwrite each other.
  function change({ view, date: nextDate }: Partial<CalendarPosition>): void {
    if (view) {
      setChosenView(view)
      localStorage.setItem(STORAGE_KEY, view)
    }
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        if (view) params.delete(VIEW_PARAM)
        // Leaving out today lets the calendar follow the current date past midnight.
        if (nextDate === today) params.delete(DATE_PARAM)
        else if (nextDate) params.set(DATE_PARAM, nextDate)
        return params
      },
      { replace: true }
    )
  }

  const position = {
    view: parseView(searchParams.get(VIEW_PARAM)) ?? chosenView ?? 'month',
    date: date && isLocalDate(date) ? date : today
  }
  return [position, change]
}

function parseView(value: string | null): CalendarView | undefined {
  return CALENDAR_VIEWS.find((view) => view === value)
}
