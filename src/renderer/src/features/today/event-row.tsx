import { ExternalLinkIcon, TriangleAlertIcon } from 'lucide-react'
import { getStartTime } from '@shared/events'
import type { GuidanceAction } from '@shared/guidance'
import { toLocalDate } from '@shared/local-date'
import type { AgendaItem } from '@shared/today'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { STAGE_LABELS } from '@/features/applications/labels'
import { StageDot } from '@/features/applications/stage-dot'
import { formatShortDate, formatTimeRange } from '@/features/events/event-time'
import { EventTypeIcon } from '@/features/events/event-type-icon'
import {
  describeConflicts,
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  getEventTitle
} from '@/features/events/labels'
import { getMeetingUrl } from '@/features/events/meeting-url'
import { describeGuidance } from '@/features/guidance/labels'
import { PrimaryAction } from '@/features/guidance/primary-action'
import { cn } from '@/lib/utils'

export interface EventRowProps {
  item: AgendaItem
  now: Date
  /** The date in the heading above, `YYYY-MM-DD`; events that started on another day show theirs. */
  groupDate?: string
  isPending?: boolean
  onOpen: () => void
  onAction: (action: GuidanceAction) => void
}

export function EventRow({
  item: { event, application, status, conflicts, guidance },
  now,
  groupDate,
  isPending,
  onOpen,
  onAction
}: EventRowProps): React.JSX.Element {
  const { type, schedule } = event
  const { company, stage } = application
  const start = new Date(getStartTime(schedule))
  const isUpcoming = status === 'upcoming'
  const isInProgress = isUpcoming && !schedule.isAllDay && now >= start
  const meetingUrl = isUpcoming ? getMeetingUrl(event) : null

  return (
    <div
      data-row-id={event.id}
      className="relative grid grid-cols-[8.5rem_minmax(0,1fr)_auto] items-center gap-4 px-3 py-2.5 hover:bg-muted/50"
    >
      <p className="text-xs text-muted-foreground tabular-nums">
        {toLocalDate(start) !== groupDate && (
          <span className="block">{formatShortDate(start)}</span>
        )}
        {formatTimeRange(schedule)}
      </p>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          {/* The pseudo-element makes the whole row clickable without nesting the actions. */}
          <button
            type="button"
            onClick={onOpen}
            className="flex min-w-0 items-center gap-2 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-3 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
          >
            <EventTypeIcon type={type} />
            <span className="sr-only">{EVENT_TYPE_LABELS[type]} </span>
            <span className="line-clamp-2 wrap-anywhere">
              <span className="font-medium">{company}</span> {getEventTitle(event)}
            </span>
          </button>
          {isInProgress && <Badge>進行中</Badge>}
          {!isUpcoming && <Badge variant="secondary">{EVENT_STATUS_LABELS[status]}</Badge>}
        </div>
        {conflicts.length > 0 && (
          <p className="mt-1 flex items-start gap-1.5 text-xs">
            <TriangleAlertIcon aria-hidden className="mt-0.5 size-3 shrink-0" />
            <span className="min-w-0 wrap-anywhere">{describeConflicts(conflicts)}</span>
          </p>
        )}
        {guidance && (
          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <StageDot stage={stage} />
            應徵{STAGE_LABELS[stage]}，{describeGuidance(guidance, now)}
          </p>
        )}
      </div>
      <div className="relative z-10 flex items-center gap-2">
        {meetingUrl && (
          <a
            href={meetingUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`開啟會議連結：${company}`}
            // Merging resolves the overlapping border colors of the variants.
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            <ExternalLinkIcon aria-hidden />
            開啟會議連結
          </a>
        )}
        {guidance && (
          <PrimaryAction
            company={company}
            guidance={guidance}
            isPending={isPending}
            onAction={onAction}
          />
        )}
      </div>
    </div>
  )
}
