import { useState } from 'react'
import { EVENT_TYPES, getEventStatus, type EventSummary, type EventType } from '@shared/events'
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
import { useCalendarPosition } from '@/features/events/use-calendar-position'
import { useExportEvents } from '@/features/events/use-export-events'
import { useRescheduleEvent } from '@/features/events/use-reschedule-event'
import { getErrorMessage } from '@/lib/error-message'
import { useNow } from '@/lib/use-now'

const NO_EVENTS: EventSummary[] = []

export function CalendarPage(): React.JSX.Element {
  const now = useNow()
  const today = toLocalDate(now)
  const [{ view, date }, changePosition] = useCalendarPosition(today)
  const [visibleTypes, setVisibleTypes] = useState<EventType[]>([...EVENT_TYPES])
  const [newEvent, setNewEvent] = useState<EventFormDefaults | null>(null)
  const { data: events, error, refetch } = useGetEventsQuery()
  const { open } = useOpenedDetail()
  const reschedule = useRescheduleEvent()
  const { isExporting, exportEvents } = useExportEvents()
  const exportable = events?.filter(
    (event) => visibleTypes.includes(event.type) && getEventStatus(event, now) === 'upcoming'
  )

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
        onViewChange={(next) => changePosition({ view: next })}
        onDateChange={(next) => changePosition({ date: next })}
        onVisibleTypesChange={setVisibleTypes}
        onCreate={() => setNewEvent({ startsAt: suggestStart(new Date()) })}
        exportCount={exportable?.length}
        isExporting={isExporting}
        onExport={exportable && (() => exportEvents(exportable))}
      />
      {/* The page scrolls instead of squeezing the days when the window is zoomed in. */}
      <div className="flex min-h-96 flex-1 flex-col">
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
            onShowWeek={(next) => changePosition({ view: 'week', date: next })}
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
