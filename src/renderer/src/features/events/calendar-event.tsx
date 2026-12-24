import {
  BanIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  ClockAlertIcon,
  TriangleAlertIcon,
  type LucideIcon
} from 'lucide-react'
import type { EventStatus, EventSummary, EventType } from '@shared/events'
import { cn } from '@/lib/utils'
import { EventTypeIcon } from './event-type-icon'
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS, getEventTitle } from './labels'

const TYPE_BORDERS: Record<EventType, string> = {
  interview: 'border-l-violet-500',
  assessment: 'border-l-sky-500',
  deadline: 'border-l-orange-500',
  follow_up: 'border-l-teal-500'
}

const TYPE_BACKGROUNDS: Record<EventType, string> = {
  interview: 'bg-violet-50 dark:bg-violet-950',
  assessment: 'bg-sky-50 dark:bg-sky-950',
  deadline: 'bg-orange-50 dark:bg-orange-950',
  follow_up: 'bg-teal-50 dark:bg-teal-950'
}

const STATUS_ICONS: Record<Exclude<EventStatus, 'upcoming'>, LucideIcon> = {
  pending: CircleDashedIcon,
  overdue: ClockAlertIcon,
  completed: CircleCheckIcon,
  cancelled: BanIcon
}

export interface CalendarEventProps {
  event: EventSummary
  status: EventStatus
  /** Omitted for all-day events. */
  startText?: string
  /** Shown only in the `column` layout, and only when there is room. */
  endText?: string
  conflicts?: EventSummary[]
  /** `row` fits on a single line; `column` fills the height of a time slot. */
  layout: 'row' | 'column'
  isDragging?: boolean
  /** Whether this segment contains the start and the end of an event that spans midnight. */
  isStart?: boolean
  isEnd?: boolean
}

/** The visible part of a calendar item; the calendar makes it focusable and clickable. */
export function CalendarEvent({
  event,
  status,
  startText,
  endText,
  conflicts = [],
  layout,
  isDragging = false,
  isStart = true,
  isEnd = true
}: CalendarEventProps): React.JSX.Element {
  const { type, company } = event
  const isRow = layout === 'row'
  const isFinished = status === 'completed' || status === 'cancelled'
  const title = getEventTitle(event)
  const typeLabel = EVENT_TYPE_LABELS[type]
  const conflictText =
    conflicts.length > 0 &&
    `與 ${conflicts.map((item) => `${item.company} ${getEventTitle(item)}`).join('、')} 衝突`
  const tooltip = [
    typeLabel,
    [startText, endText].filter(Boolean).join('–'),
    company,
    title,
    status !== 'upcoming' && EVENT_STATUS_LABELS[status],
    conflictText
  ]

  const details = (
    <span className={cn('min-w-0 truncate', status === 'cancelled' && 'line-through')}>
      <span className="font-medium">{company}</span>
      {isRow ? ' · ' : <br />}
      {title}
    </span>
  )
  const statusIcons = (
    <span className="ml-auto flex shrink-0 items-center gap-0.5 @max-[4.5rem]:ml-0">
      {conflictText && <StatusIcon icon={TriangleAlertIcon} label={conflictText} />}
      {status !== 'upcoming' && (
        <StatusIcon icon={STATUS_ICONS[status]} label={EVENT_STATUS_LABELS[status]} />
      )}
    </span>
  )
  const heading = (
    <>
      <EventTypeIcon type={type} className="size-3" />
      <span className="sr-only">{typeLabel} </span>
      {startText && (
        <span
          className={cn(
            'shrink-0 tabular-nums',
            // Lets the time wrap below the icons when several events overlap.
            !isRow && '@max-[4.5rem]:order-last'
          )}
        >
          {startText}
          {!isRow && endText && <span className="@max-[7rem]:hidden">–{endText}</span>}
        </span>
      )}
    </>
  )

  return (
    <div
      title={tooltip.filter(Boolean).join('\n')}
      className={cn(
        '@container h-full w-full min-w-0 overflow-clip border border-transparent border-l-3 text-xs/4',
        TYPE_BORDERS[type],
        isFinished
          ? 'border-y-border border-r-border bg-background text-muted-foreground'
          : cn('text-foreground', TYPE_BACKGROUNDS[type]),
        status === 'cancelled' && 'border-dashed',
        isRow ? 'flex items-center gap-1 px-1 py-px' : 'py-0.5',
        isRow && isStart && 'rounded-l-sm',
        isRow && isEnd && 'rounded-r-sm',
        !isRow && isStart && 'rounded-t-sm',
        !isRow && isEnd && 'rounded-b-sm',
        isDragging && 'shadow-lg ring-1 ring-ring'
      )}
    >
      {isRow ? (
        <>
          {heading}
          {details}
          {statusIcons}
        </>
      ) : (
        // Stays in view while a long event is scrolled.
        <div className="sticky top-0 flex flex-col px-1 @max-[4.5rem]:px-0.5">
          <span className="flex min-w-0 items-center gap-x-1 @max-[4.5rem]:flex-wrap @max-[4.5rem]:gap-x-0.5">
            {heading}
            {statusIcons}
          </span>
          {details}
        </div>
      )}
    </div>
  )
}

function StatusIcon({ icon: Icon, label }: { icon: LucideIcon; label: string }): React.JSX.Element {
  return (
    <>
      <Icon aria-hidden className="size-3" />
      <span className="sr-only"> {label}</span>
    </>
  )
}
