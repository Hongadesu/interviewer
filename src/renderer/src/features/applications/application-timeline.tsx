import type { StageChange } from '@shared/applications'
import { getEventStatus, getStartTime, type EventSummary } from '@shared/events'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatSchedule } from '@/features/events/event-time'
import { EventTypeIcon } from '@/features/events/event-type-icon'
import {
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  getEventTitle,
  INTERVIEW_RESULT_LABELS
} from '@/features/events/labels'
import { cn } from '@/lib/utils'
import { OUTCOME_LABELS, STAGE_LABELS } from './labels'
import { StageDot } from './stage-dot'

export interface ApplicationTimelineProps {
  /** Oldest first. */
  stageChanges: StageChange[]
  events: EventSummary[]
  now: Date
  openedEventId?: number
  onOpenEvent?: (id: number) => void
}

type HistoryEntry =
  { time: number; stageChange: StageChange } | { time: number; event: EventSummary }

/** Shows open events first, nearest at the top, followed by the history, newest at the top. */
export function ApplicationTimeline({
  stageChanges,
  events,
  now,
  openedEventId,
  onOpenEvent
}: ApplicationTimelineProps): React.JSX.Element {
  const openEvents = events
    .filter((event) => !isFinished(event))
    .sort((left, right) => getStartTime(left.schedule) - getStartTime(right.schedule))
  const history = [
    ...stageChanges.map((stageChange) => ({
      time: new Date(stageChange.changedAt).getTime(),
      stageChange
    })),
    ...events.filter(isFinished).map((event) => ({ time: getStartTime(event.schedule), event }))
  ]
    // Reversing first keeps the later of two simultaneous stage changes on top.
    .reverse()
    .sort((left, right) => right.time - left.time)

  const renderEvent = (event: EventSummary): React.JSX.Element => (
    <EventEntry
      key={`event-${event.id}`}
      event={event}
      now={now}
      isOpened={event.id === openedEventId}
      onOpen={onOpenEvent && (() => onOpenEvent(event.id))}
    />
  )

  return (
    <div className="flex flex-col gap-4">
      {openEvents.length > 0 && (
        <ol aria-label="未完成的行程" className="flex flex-col rounded-lg border p-3">
          {openEvents.map(renderEvent)}
        </ol>
      )}
      <ol
        reversed
        aria-label="紀錄"
        className={cn('flex flex-col', openEvents.length > 0 && 'px-3')}
      >
        {history.map((entry: HistoryEntry) =>
          'event' in entry ? (
            renderEvent(entry.event)
          ) : (
            <StageChangeEntry key={`stage-${entry.stageChange.id}`} change={entry.stageChange} />
          )
        )}
      </ol>
    </div>
  )
}

function StageChangeEntry({ change }: { change: StageChange }): React.JSX.Element {
  return (
    <TimelineEntry
      marker={<StageDot stage={change.toStage} />}
      time={formatDate(new Date(change.changedAt))}
    >
      {describeChange(change)}
      {change.outcome && <Badge variant="secondary">{OUTCOME_LABELS[change.outcome]}</Badge>}
    </TimelineEntry>
  )
}

function EventEntry({
  event,
  now,
  isOpened,
  onOpen
}: {
  event: EventSummary
  now: Date
  isOpened: boolean
  onOpen?: () => void
}): React.JSX.Element {
  const status = getEventStatus(event, now)
  const title = getEventTitle(event)
  const badge = event.result ? INTERVIEW_RESULT_LABELS[event.result] : EVENT_STATUS_LABELS[status]

  return (
    <TimelineEntry
      marker={<EventTypeIcon type={event.type} />}
      time={formatSchedule(event.schedule)}
    >
      <span className="sr-only">{EVENT_TYPE_LABELS[event.type]}</span>
      {onOpen ? (
        <button
          type="button"
          aria-current={isOpened || undefined}
          onClick={onOpen}
          className={cn(
            'rounded-sm text-left wrap-anywhere underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50',
            isOpened && 'font-medium',
            status === 'cancelled' && 'text-muted-foreground line-through'
          )}
        >
          {title}
        </button>
      ) : (
        <span className="wrap-anywhere">{title}</span>
      )}
      {status !== 'upcoming' && <Badge variant="secondary">{badge}</Badge>}
    </TimelineEntry>
  )
}

function TimelineEntry({
  marker,
  time,
  children
}: {
  marker: React.ReactNode
  time: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <li className="group flex gap-3">
      <div className="flex w-3.5 shrink-0 flex-col items-center gap-1">
        <span className="flex h-5 items-center">{marker}</span>
        <span aria-hidden className="w-px flex-1 bg-border group-last:hidden" />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 pb-4 text-sm group-last:pb-0">
        <span className="flex flex-wrap items-center gap-2">{children}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{time}</span>
      </div>
    </li>
  )
}

function isFinished({ completedAt, cancelledAt }: EventSummary): boolean {
  return completedAt !== null || cancelledAt !== null
}

function describeChange({ fromStage, toStage }: StageChange): string {
  return fromStage
    ? `從「${STAGE_LABELS[fromStage]}」移到「${STAGE_LABELS[toStage]}」`
    : `加入「${STAGE_LABELS[toStage]}」`
}
