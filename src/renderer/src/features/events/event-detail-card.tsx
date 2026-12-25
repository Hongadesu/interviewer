import {
  BanIcon,
  CalendarArrowDownIcon,
  CheckIcon,
  EllipsisIcon,
  ExternalLinkIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
  TriangleAlertIcon
} from 'lucide-react'
import { isHttpUrl } from '@shared/applications'
import {
  getEventStatus,
  getStartTime,
  hasDuration,
  type EventDetail,
  type EventSummary
} from '@shared/events'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { ExpandableText } from '@/features/applications/expandable-text'
import { formatSchedule } from './event-time'
import { EventTypeIcon } from './event-type-icon'
import {
  describeConflicts,
  EVENT_STATUS_LABELS,
  EVENT_TYPE_LABELS,
  getEventTitle,
  INTERVIEW_FORMAT_LABELS,
  INTERVIEW_LOCATION_LABELS,
  INTERVIEW_RESULT_LABELS
} from './labels'

export interface EventDetailCardProps {
  event: EventDetail
  now: Date
  conflicts?: EventSummary[]
  isPending?: boolean
  onEdit: () => void
  onRecordResult: () => void
  onComplete: () => void
  onReopen: () => void
  onCancel: () => void
  onDelete: () => void
  /** Offered only while the event is upcoming. */
  onExport?: () => void
}

export function EventDetailCard(props: EventDetailCardProps): React.JSX.Element {
  const { event, now, conflicts = [] } = props
  const { type, interview, result } = event
  const status = getEventStatus(event, now)
  const title = getEventTitle(event)
  const typeLabel = EVENT_TYPE_LABELS[type]
  const facts = interview
    ? [
        { label: '形式', value: interview.format && INTERVIEW_FORMAT_LABELS[interview.format] },
        {
          label: interview.format ? INTERVIEW_LOCATION_LABELS[interview.format] : '地點',
          value: interview.location && <Location value={interview.location} />
        },
        { label: '面試官', value: interview.interviewers }
      ].filter(({ value }) => value)
    : []

  return (
    <section
      aria-label={`${typeLabel}：${title}`}
      className="flex flex-col gap-4 rounded-lg border bg-card p-4 text-card-foreground"
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <EventTypeIcon type={type} />
          <h3 className="font-medium wrap-anywhere">{title}</h3>
          <Badge variant="secondary">
            {result ? INTERVIEW_RESULT_LABELS[result] : EVENT_STATUS_LABELS[status]}
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          {formatSchedule(event.schedule)}
        </p>
        {conflicts.length > 0 && (
          <p className="flex items-start gap-1.5 text-sm">
            <TriangleAlertIcon aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            <span className="min-w-0 wrap-anywhere">{describeConflicts(conflicts)}</span>
          </p>
        )}
      </div>
      {facts.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {facts.map(({ label, value }) => (
            <div key={label} className="col-span-2 grid grid-cols-subgrid">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {interview && <InterviewNotes {...interview} />}
      <Actions {...props} />
    </section>
  )
}

export function InterviewNotes({
  preparationNotes,
  review
}: Pick<NonNullable<EventDetail['interview']>, 'preparationNotes' | 'review'>): React.JSX.Element {
  return (
    <>
      {preparationNotes && (
        <div className="flex flex-col gap-1">
          <h4 className="text-xs text-muted-foreground">準備筆記</h4>
          <ExpandableText text={preparationNotes} />
        </div>
      )}
      {review && (
        <div className="flex flex-col gap-1">
          <h4 className="text-xs text-muted-foreground">回顧</h4>
          <ExpandableText text={review} />
        </div>
      )}
    </>
  )
}

function Actions({
  event,
  now,
  isPending = false,
  onEdit,
  onRecordResult,
  onComplete,
  onReopen,
  onCancel,
  onDelete,
  onExport
}: EventDetailCardProps): React.JSX.Element {
  const { type, schedule } = event
  const status = getEventStatus(event, now)
  const isInterview = type === 'interview'
  const isFinished = status === 'completed' || status === 'cancelled'
  const canFinish = !hasDuration(type) || now.getTime() >= getStartTime(schedule)
  const finish = isInterview
    ? { label: '記錄結果', onClick: onRecordResult }
    : { label: '標記完成', onClick: onComplete }
  // An event in progress looks the same as an upcoming one, so finishing it stays in the menu.
  const isFinishPrimary = status === 'pending' || status === 'overdue'

  return (
    <div className="flex flex-wrap gap-2">
      {/* One element for both labels, so that focus survives recording the result. */}
      {(isFinishPrimary || (isInterview && status === 'completed')) && (
        <Button
          variant={isFinishPrimary ? 'default' : 'outline'}
          size="sm"
          disabled={isPending}
          onClick={finish.onClick}
        >
          <CheckIcon />
          {isFinishPrimary ? finish.label : '更新結果'}
        </Button>
      )}
      <Button variant="outline" size="sm" disabled={isPending} onClick={onEdit}>
        <PencilIcon />
        編輯行程
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger
          disabled={isPending}
          render={<Button variant="ghost" size="icon-sm" aria-label="行程的更多操作" />}
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          {!isFinished && !isFinishPrimary && (
            <DropdownMenuItem disabled={!canFinish} onClick={finish.onClick}>
              <CheckIcon />
              {finish.label}
            </DropdownMenuItem>
          )}
          {onExport && status === 'upcoming' && (
            <DropdownMenuItem onClick={onExport}>
              <CalendarArrowDownIcon />
              匯出到行事曆
            </DropdownMenuItem>
          )}
          {isFinished ? (
            <DropdownMenuItem onClick={onReopen}>
              <RotateCcwIcon />
              恢復為未完成
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={onCancel}>
              <BanIcon />
              取消行程
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onClick={onDelete}>
            <Trash2Icon />
            刪除
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function Location({ value }: { value: string }): React.JSX.Element {
  if (!isHttpUrl(value)) return <>{value}</>
  return (
    <a
      href={value}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1.5 rounded-sm underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      開啟會議連結
      <ExternalLinkIcon aria-hidden className="size-3.5" />
    </a>
  )
}
