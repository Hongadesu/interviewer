import type { ApplicationSummary } from '@shared/applications'
import { daysSince } from '@shared/days-since'
import type { EventSummary } from '@shared/events'
import { Badge } from '@/components/ui/badge'
import { formatRelativeStart } from '@/features/events/event-time'
import { EventTypeIcon } from '@/features/events/event-type-icon'
import { EVENT_TYPE_LABELS } from '@/features/events/labels'
import { cn } from '@/lib/utils'
import { OUTCOME_LABELS } from './labels'

export interface ApplicationCardProps {
  application: ApplicationSummary
  now: Date
  nextEvent?: EventSummary
  menu: React.ReactNode
  onOpen: () => void
  isDragging?: boolean
  dropEdge?: 'top' | 'bottom'
  ref?: React.Ref<HTMLElement>
}

export function ApplicationCard({
  application,
  now,
  nextEvent,
  menu,
  onOpen,
  isDragging = false,
  dropEdge,
  ref
}: ApplicationCardProps): React.JSX.Element {
  const { company, title, outcome, stageEnteredAt } = application

  return (
    <article
      ref={ref}
      data-application-id={application.id}
      className={cn(
        'relative rounded-lg border bg-card p-3 text-card-foreground shadow-xs transition-[border-color,box-shadow] hover:border-ring/60 hover:shadow-sm',
        isDragging && 'border-dashed border-ring bg-transparent shadow-none'
      )}
    >
      {dropEdge && (
        <div
          aria-hidden
          className={cn(
            // Stays above the drag preview, which would otherwise cover it.
            'pointer-events-none absolute inset-x-0 z-60 h-0.5 rounded-full bg-primary',
            dropEdge === 'top' ? '-top-[6px]' : '-bottom-[6px]'
          )}
        />
      )}
      <div className="flex items-start gap-2">
        {/* The pseudo-element makes the whole card clickable without nesting the menu button. */}
        <button
          type="button"
          onClick={onOpen}
          className="min-w-0 flex-1 text-left outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
        >
          <span className="line-clamp-2 text-sm font-medium wrap-anywhere">{company}</span>
          <span className="mt-0.5 line-clamp-2 text-sm wrap-anywhere text-muted-foreground">
            {title}
          </span>
        </button>
        <div className="relative z-10 -mt-1 -mr-1">{menu}</div>
      </div>
      {nextEvent && <NextEvent event={nextEvent} now={now} />}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        {outcome && <Badge variant="secondary">{OUTCOME_LABELS[outcome]}</Badge>}
        <span>{describeDays(daysSince(stageEnteredAt, now), outcome !== null)}</span>
      </div>
    </article>
  )
}

function NextEvent({ event, now }: { event: EventSummary; now: Date }): React.JSX.Element {
  const { type, title, round, schedule } = event
  const name = type === 'interview' ? `第 ${round} 輪` : title || EVENT_TYPE_LABELS[type]

  return (
    <p className="mt-3 flex items-center gap-1.5 text-xs">
      <EventTypeIcon type={type} />
      <span className="sr-only">下一個行程：{EVENT_TYPE_LABELS[type]} </span>
      <span className="min-w-0 truncate">{name}</span>
      <span aria-hidden>·</span>
      <span className="shrink-0">{formatRelativeStart(schedule, now)}</span>
    </p>
  )
}

function describeDays(days: number, isClosed: boolean): string {
  if (isClosed) return days === 0 ? '今天結束' : `${days} 天前結束`
  return days === 0 ? '今天進入此階段' : `停留 ${days} 天`
}
