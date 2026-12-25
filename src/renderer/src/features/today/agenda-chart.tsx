import { TriangleAlertIcon } from 'lucide-react'
import { Link, type To } from 'react-router'
import { EVENT_TYPES, type EventType } from '@shared/events'
import { parseLocalDate } from '@shared/local-date'
import type { Agenda, AgendaItem } from '@shared/today'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { formatMonthDay, formatWeekday } from '@/features/events/event-time'
import { EventTypeIcon } from '@/features/events/event-type-icon'
import { EVENT_TYPE_LABELS } from '@/features/events/labels'
import { cn } from '@/lib/utils'

const TYPE_FILLS: Record<EventType, string> = {
  interview: 'bg-violet-500',
  assessment: 'bg-sky-500',
  deadline: 'bg-orange-500',
  follow_up: 'bg-teal-500'
}

/** Keeps a single event from filling the whole height. */
const MIN_SCALE = 4

export interface AgendaChartProps {
  agenda: Agenda
  passedLink: To
  /** Receives a local calendar date, `YYYY-MM-DD`. */
  getDayLink: (date: string) => To
}

export function AgendaChart({
  agenda: { passed, days },
  passedLink,
  getDayLink
}: AgendaChartProps): React.JSX.Element {
  const scale = Math.max(MIN_SCALE, passed.length, ...days.map(({ items }) => items.length))

  return (
    <TooltipProvider delay={300}>
      <div className="flex flex-col gap-2">
        <ol className="grid grid-cols-8">
          <li className="border-r">
            <AgendaColumn label="逾期" items={passed} scale={scale} to={passedLink} />
          </li>
          {days.map(({ date, items }, index) => {
            const day = parseLocalDate(date)
            return (
              <li key={date}>
                <AgendaColumn
                  label={index === 0 ? '今天' : formatWeekday(day)}
                  day={day}
                  items={items}
                  scale={scale}
                  to={getDayLink(date)}
                />
              </li>
            )
          })}
        </ol>
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {EVENT_TYPES.map((type) => (
            <li key={type} className="flex items-center gap-1">
              <span aria-hidden className={cn('size-2 rounded-xs', TYPE_FILLS[type])} />
              <EventTypeIcon type={type} className="size-3" />
              {EVENT_TYPE_LABELS[type]}
            </li>
          ))}
          <li className="flex items-center gap-1">
            <TriangleAlertIcon aria-hidden className="size-3" />
            時間衝突
          </li>
        </ul>
      </div>
    </TooltipProvider>
  )
}

interface AgendaColumnProps {
  label: string
  /** Omitted for the column of passed events. */
  day?: Date
  items: AgendaItem[]
  scale: number
  to: To
}

function AgendaColumn({ label, day, items, scale, to }: AgendaColumnProps): React.JSX.Element {
  const typeCounts = EVENT_TYPES.map((type) => ({
    type,
    count: items.filter(({ event }) => event.type === type).length
  })).filter(({ count }) => count > 0)
  const conflictCount = items.filter(({ conflicts }) => conflicts.length > 0).length

  const details = [
    typeCounts.map(({ type, count }) => `${EVENT_TYPE_LABELS[type]} ${count}`).join('、'),
    conflictCount > 0 && `${conflictCount} 個時間衝突`
  ]
    .filter(Boolean)
    .join('，')
  const summary = items.length > 0 ? `${items.length} 個行程，${details}` : '沒有行程'

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Link
            to={to}
            className="@container flex flex-col items-center rounded-md pb-1 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        }
      >
        <span aria-hidden className="flex h-24 w-full flex-col items-center justify-end border-b">
          <span
            className={cn(
              'flex h-5 items-center gap-0.5 font-medium tabular-nums',
              items.length === 0 && 'text-muted-foreground'
            )}
          >
            {conflictCount > 0 && <TriangleAlertIcon className="size-3" />}
            {items.length}
          </span>
          {items.length > 0 && (
            <span
              className="flex min-h-fit w-6 flex-col-reverse gap-0.5 overflow-hidden rounded-t-sm"
              style={{ height: `calc((100% - 1.25rem) * ${items.length / scale})` }}
            >
              {typeCounts.map(({ type, count }) => (
                <span
                  key={type}
                  className={cn('min-h-0.5 basis-0', TYPE_FILLS[type])}
                  style={{ flexGrow: count }}
                />
              ))}
            </span>
          )}
        </span>
        <span className="mt-1 text-xs">{label}</span>
        <span aria-hidden className="h-4 text-xs text-muted-foreground tabular-nums">
          {/* Only the day fits when the window is zoomed in. */}
          {day && <span className="@max-[2.25rem]:hidden">{day.getMonth() + 1}/</span>}
          {day?.getDate()}
        </span>
        {day && <span className="sr-only">{formatMonthDay(day)}</span>}
        <span className="sr-only">{summary}</span>
        <span className="mt-0.5 flex h-3 gap-px">
          {typeCounts.map(({ type }) => (
            <EventTypeIcon key={type} type={type} className="size-3" />
          ))}
        </span>
      </TooltipTrigger>
      <TooltipContent>{summary}</TooltipContent>
    </Tooltip>
  )
}
