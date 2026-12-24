import { useEffect, useMemo, useRef } from 'react'
import FullCalendar, {
  type CalendarOptions,
  type CalendarRef,
  type EventInput,
  type EventDisplayInfo
} from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import interactionPlugin from '@fullcalendar/react/interaction'
import zhTwLocale from '@fullcalendar/react/locales/zh-tw'
import timeGridPlugin from '@fullcalendar/react/timegrid'
import '@fullcalendar/react/skeleton.css'
import {
  findConflicts,
  getEventStatus,
  type EventSchedule,
  type EventStatus,
  type EventSummary,
  type EventType
} from '@shared/events'
import { toLocalDate } from '@shared/local-date'
import { cn } from '@/lib/utils'
import { CalendarEvent, type CalendarEventProps } from './calendar-event'
import type { CalendarView } from './calendar-period'

const VIEW_NAMES: Record<CalendarView, string> = { month: 'dayGridMonth', week: 'timeGridWeek' }
const PLUGINS = [dayGridPlugin, timeGridPlugin, interactionPlugin]
const DEFAULT_START_HOUR = 10
const POINT_EVENT_MINUTES = 30
const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ring'

/** A position the user picked for a new event. */
export interface CalendarSlot {
  startsAt: Date
  isAllDay: boolean
}

export interface EventsCalendarProps {
  view: CalendarView
  /** Any date within the shown period, `YYYY-MM-DD`. */
  date: string
  now: Date
  /** Includes hidden types, which still count as conflicts. */
  events: EventSummary[]
  visibleTypes: EventType[]
  onOpen: (event: EventSummary) => void
  onCreateAt: (slot: CalendarSlot) => void
  onReschedule: (event: EventSummary, schedule: EventSchedule) => void
  onShowWeek: (date: string) => void
}

interface ItemProps {
  event: EventSummary
  status: EventStatus
  conflicts: EventSummary[]
}

export function EventsCalendar({
  view,
  date,
  now,
  events,
  visibleTypes,
  onOpen,
  onCreateAt,
  onReschedule,
  onShowWeek
}: EventsCalendarProps): React.JSX.Element {
  const ref = useRef<CalendarRef>(null)
  const timeZone = getTimeZone()

  const items = useMemo(
    () =>
      events
        .filter(({ type }) => visibleTypes.includes(type))
        .map((event) => toEventInput(event, events, now)),
    [events, visibleTypes, now]
  )

  useEffect(() => {
    ref.current?.getApi().changeView(VIEW_NAMES[view], date)
  }, [view, date])

  return (
    <FullCalendar
      // The calendar keeps the parsed local times of its events, so a new time zone needs a remount.
      key={timeZone}
      ref={ref}
      {...STATIC_OPTIONS}
      initialView={VIEW_NAMES[view]}
      initialDate={date}
      now={now}
      events={items}
      eventClick={({ event }) => onOpen(getItem(event).event)}
      dateClick={({ date: clicked, allDay, view: { type } }) => {
        const startsAt = new Date(clicked)
        const isMonth = type === VIEW_NAMES.month
        if (isMonth) startsAt.setHours(DEFAULT_START_HOUR)
        onCreateAt({ startsAt, isAllDay: allDay && !isMonth })
      }}
      eventDrop={({ event: { start, end, startStr, extendedProps } }) => {
        const { event } = extendedProps as ItemProps
        if (event.schedule.isAllDay) {
          onReschedule(event, { ...event.schedule, startsAt: startStr })
          return
        }
        onReschedule(event, {
          isAllDay: false,
          startsAt: start!.toISOString(),
          endsAt: event.schedule.endsAt && end!.toISOString(),
          timeZone
        })
      }}
      moreLinkClick={({ date: clicked }) => {
        onShowWeek(toLocalDate(clicked))
        // Returning nothing would open a popover.
        return VIEW_NAMES.week
      }}
    />
  )
}

const STATIC_OPTIONS = {
  plugins: PLUGINS,
  locale: zhTwLocale,
  firstDay: 1,
  height: '100%',
  headerToolbar: false,
  fixedWeekCount: false,
  nowIndicator: true,
  allDayText: '全天',

  eventDisplay: 'block',
  editable: true,
  eventDurationEditable: false,
  eventAllow: (target, event) => target.allDay === event?.allDay,
  snapDuration: '00:15:00',
  // Slightly early so that the 08:00 label is not cut off.
  scrollTime: '07:45:00',
  scrollTimeReset: false,
  slotMinHeight: 28,
  slotEventOverlap: false,
  slotHeaderFormat: { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' },
  dayMaxEvents: true,
  moreLinkContent: ({ num }) => `還有 ${num} 項`,
  moreLinkHint: (num) => `還有 ${num} 項，開啟週檢視`,

  tableClass: 'overflow-hidden rounded-lg border bg-background text-foreground',
  dayHeaderClass: 'border border-border',
  dayHeaderInnerClass: 'px-2 py-1.5 text-xs text-muted-foreground',
  dayHeaderDividerClass: 'border-b border-border',
  dayRowClass: 'border border-border',
  dayCellClass: ({ isToday }) => cn('border border-border', isToday && 'bg-muted/60'),
  dayLaneClass: ({ isToday }) => cn('border border-border', isToday && 'bg-muted/60'),
  highlightClass: 'bg-ring/25',

  eventClass: cn('rounded-sm', FOCUS_RING),
  eventInnerClass: 'min-w-0',
  rowEventClass: 'mx-0.5 mb-0.5',
  columnEventClass: 'pb-px pr-px',
  columnEventInnerClass: 'h-full',
  eventContent: renderEvent,
  rowMoreLinkClass: cn('mx-0.5 mb-0.5 rounded-sm hover:bg-muted', FOCUS_RING),
  rowMoreLinkInnerClass: 'px-1 py-0.5 text-xs/4 text-muted-foreground',

  allDayHeaderClass: 'justify-end',
  allDayHeaderInnerClass: 'my-1.5 px-2 text-xs text-muted-foreground',
  allDayDividerClass: 'border-b border-border',
  slotHeaderClass: 'justify-end',
  slotHeaderInnerClass: ({ isFirst }) =>
    cn('relative -top-2 px-2 text-xs text-muted-foreground tabular-nums', isFirst && 'hidden'),
  slotHeaderDividerClass: 'border-e border-border',
  slotLaneClass: ({ isMinor }) => cn('border border-border', isMinor && 'border-dotted'),
  nowIndicatorLineClass: 'border-t-2 border-primary',
  fillerClass: 'border border-border',

  views: {
    dayGridMonth: {
      dayCellTopClass: 'flex justify-end p-1',
      dayCellTopContent: ({ dayNumberText, isToday, isOther }) => (
        <span
          className={cn(
            'flex size-5 items-center justify-center rounded-full text-xs tabular-nums',
            isOther && 'text-muted-foreground',
            isToday && 'bg-primary font-medium text-primary-foreground'
          )}
        >
          {parseInt(dayNumberText, 10)}
        </span>
      )
    },
    timeGridWeek: {
      dayHeaderContent: ({ weekdayText, dayNumberText, isToday }) => (
        <span className="flex items-center gap-1.5">
          {weekdayText}
          <span
            className={cn(
              'flex h-5 min-w-5 items-center justify-center rounded-full text-foreground tabular-nums',
              isToday && 'bg-primary font-medium text-primary-foreground'
            )}
          >
            {parseInt(dayNumberText, 10)}
          </span>
        </span>
      ),
      dayCellTopClass: 'min-h-0.5',
      // Leaves room to click below the last all-day event.
      dayCellBottomClass: 'min-h-3'
    }
  }
} satisfies CalendarOptions

function renderEvent({
  event: item,
  view,
  isStart,
  isEnd,
  isMirror,
  isShort
}: EventDisplayInfo): React.JSX.Element {
  // Short events only have room for a single line.
  const isColumn = view.type === VIEW_NAMES.week && !item.allDay && !isShort
  return (
    <CalendarEvent
      {...getItem(item)}
      layout={isColumn ? 'column' : 'row'}
      {...getTimes(item)}
      isDragging={isMirror}
      isStart={isStart}
      isEnd={isEnd}
    />
  )
}

function getItem({ extendedProps }: EventDisplayInfo['event']): ItemProps {
  const { event, status, conflicts } = extendedProps as ItemProps
  return { event, status, conflicts }
}

function toEventInput(event: EventSummary, events: EventSummary[], now: Date): EventInput {
  const { id, schedule } = event
  const status = getEventStatus(event, now)
  const props: ItemProps = { event, status, conflicts: findConflicts(event, events) }

  return {
    id: String(id),
    allDay: schedule.isAllDay,
    start: schedule.startsAt,
    end: schedule.isAllDay ? undefined : (schedule.endsAt ?? getPointEventEnd(schedule.startsAt)),
    editable: status !== 'completed' && status !== 'cancelled',
    extendedProps: props
  }
}

/** Gives an event without an end a visible height, without spilling into the next day. */
function getPointEventEnd(startsAt: string): Date {
  const start = new Date(startsAt)
  const midnight = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1)
  return new Date(Math.min(start.getTime() + POINT_EVENT_MINUTES * 60_000, midnight.getTime()))
}

/** Reads the calendar's own times so that the text follows the item while it is dragged. */
function getTimes({
  allDay,
  start,
  end,
  extendedProps
}: EventDisplayInfo['event']): Pick<CalendarEventProps, 'startText' | 'endText'> {
  if (allDay || !start) return {}
  const hasEnd = (extendedProps as ItemProps).event.schedule.endsAt !== null
  return { startText: formatTime(start), endText: hasEnd && end ? formatTime(end) : undefined }
}

function formatTime(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0')
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function getTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}
