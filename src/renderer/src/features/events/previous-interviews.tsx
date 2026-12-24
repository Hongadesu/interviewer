import { getStartTime, type EventDetail } from '@shared/events'
import { Badge } from '@/components/ui/badge'
import { InterviewNotes } from './event-detail-card'
import { formatSchedule } from './event-time'
import { getEventTitle, INTERVIEW_RESULT_LABELS } from './labels'

export interface PreviousInterviewsProps {
  /** The opened interview; only earlier ones are listed. */
  current: EventDetail
  /** Every event of the application. */
  events: EventDetail[]
}

/** Latest first, with notes visible so that no extra click is needed before an interview. */
export function PreviousInterviews({
  current,
  events
}: PreviousInterviewsProps): React.JSX.Element | null {
  const startsAt = getStartTime(current.schedule)
  const interviews = events
    .filter(
      ({ id, type, schedule, cancelledAt }) =>
        id !== current.id &&
        type === 'interview' &&
        !cancelledAt &&
        getStartTime(schedule) < startsAt
    )
    .sort((left, right) => getStartTime(right.schedule) - getStartTime(left.schedule))
  if (interviews.length === 0) return null

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-medium">前幾輪面試</h3>
      <ul className="flex flex-col divide-y rounded-lg border">
        {interviews.map((event) => {
          const { preparationNotes, review } = event.interview!
          return (
            <li key={event.id} className="flex flex-col gap-2 p-3">
              <div className="flex flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="wrap-anywhere">{getEventTitle(event)}</span>
                  {event.result && (
                    <Badge variant="secondary">{INTERVIEW_RESULT_LABELS[event.result]}</Badge>
                  )}
                </span>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatSchedule(event.schedule)}
                </span>
              </div>
              {preparationNotes || review ? (
                <InterviewNotes preparationNotes={preparationNotes} review={review} />
              ) : (
                <p className="text-sm text-muted-foreground">沒有筆記</p>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
