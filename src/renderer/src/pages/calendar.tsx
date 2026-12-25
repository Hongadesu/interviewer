import { useState } from 'react'
import { EVENT_TYPES, type EventSummary, type EventType } from '@shared/events'
import { toLocalDate } from '@shared/local-date'
import { useGetEventsQuery } from '@/app/api'
import { LoadError } from '@/components/load-error'
import { useOpenedDetail } from '@/features/applications/use-opened-detail'
import { CalendarToolbar } from '@/features/events/calendar-toolbar'
import { CreateEvent } from '@/features/events/create-event'
import {
  suggestStart,
  suggestStartOn,
  type EventFormDefaults
} from '@/features/events/event-form-values'
import { EventsCalendar, type CalendarSlot } from '@/features/events/events-calendar'
import { useCalendarDate } from '@/features/events/use-calendar-date'
import { useCalendarView } from '@/features/events/use-calendar-view'
import { useRescheduleEvent } from '@/features/events/use-reschedule-event'
import { getErrorMessage } from '@/lib/error-message'
import { useNow } from '@/lib/use-now'

const NO_EVENTS: EventSummary[] = []

export function CalendarPage(): React.JSX.Element {
  const now = useNow()
  const today = toLocalDate(now)
  const [view, setView] = useCalendarView()
  const [date, setDate] = useCalendarDate(today)
  const [visibleTypes, setVisibleTypes] = useState<EventType[]>([...EVENT_TYPES])
  const [newEvent, setNewEvent] = useState<EventFormDefaults | null>(null)
  const { data: events, error, refetch } = useGetEventsQuery()
  const { open } = useOpenedDetail()
  const reschedule = useRescheduleEvent()

  function createAt({ startsAt, isAllDay }: CalendarSlot): void {
    // Interviews always have a time, so the all-day row suggests a deadline instead.
    if (isAllDay) setNewEvent({ startsAt: suggestStartOn(startsAt), type: 'deadline' })
    else setNewEvent({ startsAt, isAllDay: view === 'month' })
  }

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      <CalendarToolbar
        view={view}
        date={date}
        today={today}
        visibleTypes={visibleTypes}
        onViewChange={setView}
        onDateChange={setDate}
        onVisibleTypesChange={setVisibleTypes}
        onCreate={() => setNewEvent({ startsAt: suggestStart(new Date()) })}
      />
      <div className="min-h-0 flex-1">
        {!events && error ? (
          <LoadError title="無法載入行程" message={getErrorMessage(error)!} onRetry={refetch} />
        ) : (
          <EventsCalendar
            view={view}
            date={date}
            now={now}
            events={events ?? NO_EVENTS}
            visibleTypes={visibleTypes}
            onOpen={({ id, applicationId }) => open(applicationId, id)}
            onCreateAt={createAt}
            onReschedule={reschedule}
            onShowWeek={(next) => {
              setView('week')
              setDate(next)
            }}
          />
        )}
      </div>
      <CreateEvent
        defaults={newEvent}
        onClose={() => setNewEvent(null)}
        // A new event must not disappear behind the filter.
        onCreated={({ type }) =>
          setVisibleTypes((current) =>
            EVENT_TYPES.filter((item) => item === type || current.includes(item))
          )
        }
      />
    </div>
  )
}
