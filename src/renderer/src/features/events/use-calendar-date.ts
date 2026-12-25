import { useSearchParams } from 'react-router'
import { isLocalDate } from '@shared/local-date'

const PARAM = 'date'

/** Keeps the shown date in the address so that other pages can link to a day. */
export function useCalendarDate(today: string): [date: string, change: (date: string) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const date = searchParams.get(PARAM)

  function change(next: string): void {
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current)
        // Leaving out today lets the calendar follow the current date past midnight.
        if (next === today) params.delete(PARAM)
        else params.set(PARAM, next)
        return params
      },
      { replace: true }
    )
  }

  return [date && isLocalDate(date) ? date : today, change]
}
