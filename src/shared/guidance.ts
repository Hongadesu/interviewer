import type { ApplicationSummary, Outcome, Stage } from './applications'
import { daysSince } from './days-since'
import { getEventStatus, getStartTime, type EventSummary, type EventType } from './events'

export const ACTION_STATUSES = [
  'needs_action',
  'deciding',
  'scheduled',
  'stale',
  'waiting'
] as const
/** Tells whose turn it is. */
export type ActionStatus = (typeof ACTION_STATUSES)[number]

/** Local calendar days without activity before an application is worth following up. */
export const STALE_AFTER_DAYS = 7

export type GuidanceReason =
  | { kind: 'event_passed'; event: EventSummary }
  | { kind: 'interview_failed'; event: EventSummary }
  | { kind: 'offer_without_deadline' }
  | { kind: 'offer_deadline'; event: EventSummary }
  | { kind: 'offer_deadline_completed' }
  /** The application has interviews but has not reached the interviewing stage. */
  | { kind: 'interview_before_stage'; event: EventSummary }
  | { kind: 'event_upcoming'; event: EventSummary }
  | { kind: 'interview_passed'; event: EventSummary }
  | { kind: 'awaiting_result'; event: EventSummary }
  | { kind: 'no_interview' }
  | { kind: 'awaiting_reply' }
  | { kind: 'saved' }

export type GuidanceAction =
  | { kind: 'record_result' | 'complete' | 'reschedule' | 'cancel'; eventId: number }
  | { kind: 'create_event'; type: EventType; daysFromNow?: number }
  | { kind: 'move'; stage: Exclude<Stage, 'closed'> }
  | { kind: 'close'; suggestedOutcome?: Outcome }

export interface Guidance {
  status: ActionStatus
  reason: GuidanceReason
  /** Most relevant first; empty when there is nothing to suggest. */
  actions: GuidanceAction[]
  daysSinceActivity: number
}

type Suggestion = Pick<Guidance, 'reason' | 'actions'>

type GuidedApplication = Pick<ApplicationSummary, 'stage' | 'stageEnteredAt' | 'lastActivityAt'>

interface Situation {
  stage: Exclude<Stage, 'closed'>
  stageEnteredAt: string
  isStale: boolean
  /** The earliest event that has passed without being handled. */
  passedEvent?: EventSummary
  nextEvent?: EventSummary
  nextInterview?: EventSummary
  nextDeadline?: EventSummary
  lastInterview?: EventSummary
  completedDeadlines: EventSummary[]
}

const WAIT_ANOTHER_WEEK: GuidanceAction = {
  kind: 'create_event',
  type: 'follow_up',
  daysFromNow: 7
}
const SCHEDULE_INTERVIEW: GuidanceAction = { kind: 'create_event', type: 'interview' }
const CLOSE_AS_GHOSTED: GuidanceAction = { kind: 'close', suggestedOutcome: 'ghosted' }

/**
 * Derives whose turn it is and what the user could do next.
 * Expects every event of the application; returns `null` for closed applications.
 */
export function getGuidance(
  application: GuidedApplication,
  events: readonly EventSummary[],
  now: Date
): Guidance | null {
  const { stage } = application
  if (stage === 'closed') return null

  const daysSinceActivity = daysSince(application.lastActivityAt, now)
  const situation = assess({ ...application, stage }, events, now, daysSinceActivity)
  return { status: getActionStatus(situation), ...suggest(situation), daysSinceActivity }
}

function assess(
  { stage, stageEnteredAt, lastActivityAt }: GuidedApplication & Pick<Situation, 'stage'>,
  events: readonly EventSummary[],
  now: Date,
  daysSinceActivity: number
): Situation {
  const sorted = [...events].sort(
    (left, right) => getStartTime(left.schedule) - getStartTime(right.schedule)
  )
  const upcoming = sorted.filter((event) => getEventStatus(event, now) === 'upcoming')
  const completed = sorted.filter((event) => getEventStatus(event, now) === 'completed')
  const lastInterview = completed.findLast(({ type }) => type === 'interview')
  // After a move back, an old result must not immediately suggest leaving the stage again.
  const isResultOutdated =
    lastActivityAt <= stageEnteredAt &&
    (stage !== 'interviewing' || lastInterview?.result === 'failed')

  return {
    stage,
    stageEnteredAt,
    isStale: daysSinceActivity >= STALE_AFTER_DAYS,
    passedEvent: sorted.find((event) =>
      ['pending', 'overdue'].includes(getEventStatus(event, now))
    ),
    nextEvent: upcoming[0],
    nextInterview: upcoming.find(({ type }) => type === 'interview'),
    nextDeadline: upcoming.find(({ type }) => type === 'deadline'),
    lastInterview: isResultOutdated ? undefined : lastInterview,
    completedDeadlines: completed.filter(({ type }) => type === 'deadline')
  }
}

function getActionStatus(situation: Situation): ActionStatus {
  const { stage, passedEvent, nextEvent, isStale } = situation
  if (passedEvent) return 'needs_action'
  if (stage === 'offer') return 'deciding'
  if (stage !== 'saved' && hasFailed(situation)) return 'needs_action'
  if (nextEvent) return 'scheduled'
  if (stage === 'saved') return 'deciding'
  return isStale ? 'stale' : 'waiting'
}

function suggest(situation: Situation): Suggestion {
  const { stage, passedEvent, nextEvent } = situation

  if (passedEvent) return suggestHandling(passedEvent)
  if (stage === 'offer') return suggestForOffer(situation)
  if (stage === 'saved') {
    return {
      reason: nextEvent ? { kind: 'event_upcoming', event: nextEvent } : { kind: 'saved' },
      actions: []
    }
  }
  return stage === 'applied' ? suggestForApplied(situation) : suggestForInterviewing(situation)
}

function suggestHandling(event: EventSummary): Suggestion {
  const { id: eventId, type } = event
  return {
    reason: { kind: 'event_passed', event },
    actions: [
      { kind: type === 'interview' ? 'record_result' : 'complete', eventId },
      { kind: 'reschedule', eventId },
      { kind: 'cancel', eventId }
    ]
  }
}

function suggestForOffer({
  stageEnteredAt,
  nextDeadline,
  completedDeadlines
}: Situation): Suggestion {
  const close: GuidanceAction = { kind: 'close' }
  if (nextDeadline) {
    return { reason: { kind: 'offer_deadline', event: nextDeadline }, actions: [close] }
  }
  if (completedDeadlines.some(({ completedAt }) => completedAt! >= stageEnteredAt)) {
    return { reason: { kind: 'offer_deadline_completed' }, actions: [close] }
  }
  return {
    reason: { kind: 'offer_without_deadline' },
    actions: [{ kind: 'create_event', type: 'deadline' }, close]
  }
}

function suggestForApplied(situation: Situation): Suggestion {
  const { nextEvent, nextInterview, lastInterview, isStale } = situation
  const moveToInterviewing: GuidanceAction = { kind: 'move', stage: 'interviewing' }

  const failed = suggestClosingAfterFailure(situation)
  if (failed) return failed

  const interview = nextInterview ?? lastInterview
  if (interview) {
    return {
      reason: { kind: 'interview_before_stage', event: interview },
      actions: [moveToInterviewing]
    }
  }
  if (nextEvent) return { reason: { kind: 'event_upcoming', event: nextEvent }, actions: [] }
  return {
    reason: { kind: 'awaiting_reply' },
    actions: isStale
      ? [moveToInterviewing, { kind: 'move', stage: 'saved' }, CLOSE_AS_GHOSTED, WAIT_ANOTHER_WEEK]
      : []
  }
}

function suggestForInterviewing(situation: Situation): Suggestion {
  const { nextEvent, lastInterview, isStale } = situation

  const failed = suggestClosingAfterFailure(situation)
  if (failed) return failed

  if (nextEvent) return { reason: { kind: 'event_upcoming', event: nextEvent }, actions: [] }

  const whenStale = isStale ? [WAIT_ANOTHER_WEEK, CLOSE_AS_GHOSTED] : []
  if (!lastInterview) {
    return { reason: { kind: 'no_interview' }, actions: [SCHEDULE_INTERVIEW, ...whenStale] }
  }
  if (lastInterview.result === 'passed') {
    return {
      reason: { kind: 'interview_passed', event: lastInterview },
      actions: [SCHEDULE_INTERVIEW, { kind: 'move', stage: 'offer' }, ...whenStale]
    }
  }
  return {
    reason: { kind: 'awaiting_result', event: lastInterview },
    actions: isStale ? [{ kind: 'record_result', eventId: lastInterview.id }, ...whenStale] : []
  }
}

function hasFailed({ nextInterview, lastInterview }: Situation): boolean {
  return !nextInterview && lastInterview?.result === 'failed'
}

function suggestClosingAfterFailure(situation: Situation): Suggestion | undefined {
  const { lastInterview } = situation
  if (!lastInterview || !hasFailed(situation)) return undefined
  return {
    reason: { kind: 'interview_failed', event: lastInterview },
    actions: [{ kind: 'close', suggestedOutcome: 'rejected' }]
  }
}
