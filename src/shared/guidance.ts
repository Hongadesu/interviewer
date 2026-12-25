import type { ApplicationSummary, Outcome, Stage } from './applications'
import { daysSince } from './days-since'
import {
  getEventStatus,
  hasDuration,
  sortByStart,
  type EventSummary,
  type EventType
} from './events'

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
  /** An upcoming event does not belong in the current stage. */
  | { kind: 'event_outside_stage'; event: EventSummary }
  /** The application has interview results but has not reached the interviewing stage. */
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
  /** `null` for closed applications, whose turn it no longer is. */
  status: ActionStatus | null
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
  /** The earliest upcoming event that does not belong in the stage. */
  misplacedEvent?: EventSummary
  nextDeadline?: EventSummary
  lastInterview?: EventSummary
  completedDeadlines: EventSummary[]
}

const WAIT_ANOTHER_WEEK: GuidanceAction = {
  kind: 'create_event',
  type: 'follow_up',
  daysFromNow: 7
}
const MOVE_TO_INTERVIEWING: GuidanceAction = { kind: 'move', stage: 'interviewing' }
const SCHEDULE_INTERVIEW: GuidanceAction = { kind: 'create_event', type: 'interview' }
const CLOSE_AS_GHOSTED: GuidanceAction = { kind: 'close', suggestedOutcome: 'ghosted' }

/** Interviews and assessments belong in the interviewing stage; other events fit anywhere. */
function fitsStage(type: EventType, stage: Stage): boolean {
  return stage === 'interviewing' || !hasDuration(type)
}

/** Counts the events that are either passed and still open or outside their stage. */
export function countUnhandledEvents(
  stage: Stage,
  events: readonly EventSummary[],
  now: Date
): number {
  return events.filter((event) => hasPassedUnhandled(event, now) || isMisplaced(event, stage, now))
    .length
}

/**
 * Derives whose turn it is and what the user could do next.
 * Expects every event of the application; a closed one only gets guidance for misplaced events.
 */
export function getGuidance(
  application: GuidedApplication,
  events: readonly EventSummary[],
  now: Date
): Guidance | null {
  const { stage } = application
  const daysSinceActivity = daysSince(application.lastActivityAt, now)
  if (stage === 'closed') {
    const event = sortByStart(events).find((item) => isMisplaced(item, stage, now))
    return event ? { status: null, ...suggestRelocating(event), daysSinceActivity } : null
  }

  const situation = assess({ ...application, stage }, events, now, daysSinceActivity)
  return { status: getActionStatus(situation), ...suggest(situation), daysSinceActivity }
}

export function deriveGuidances(
  applications: readonly ApplicationSummary[],
  eventsByApplication: ReadonlyMap<number, EventSummary[]>,
  now: Date
): Map<number, Guidance> {
  const guidances = new Map<number, Guidance>()
  for (const application of applications) {
    const guidance = getGuidance(application, eventsByApplication.get(application.id) ?? [], now)
    if (guidance) guidances.set(application.id, guidance)
  }
  return guidances
}

export function countStatuses(
  applications: readonly ApplicationSummary[],
  guidances: ReadonlyMap<number, Guidance>
): Record<ActionStatus, number> {
  const counts = Object.fromEntries(ACTION_STATUSES.map((status) => [status, 0])) as Record<
    ActionStatus,
    number
  >
  for (const { id } of applications) {
    const status = guidances.get(id)?.status
    if (status) counts[status] += 1
  }
  return counts
}

function assess(
  { stage, stageEnteredAt, lastActivityAt }: GuidedApplication & Pick<Situation, 'stage'>,
  events: readonly EventSummary[],
  now: Date,
  daysSinceActivity: number
): Situation {
  const sorted = sortByStart(events)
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
    passedEvent: sorted.find((event) => hasPassedUnhandled(event, now)),
    misplacedEvent: sorted.find((event) => isMisplaced(event, stage, now)),
    nextEvent: upcoming[0],
    nextInterview: upcoming.find(({ type }) => type === 'interview'),
    nextDeadline: upcoming.find(({ type }) => type === 'deadline'),
    lastInterview: isResultOutdated ? undefined : lastInterview,
    completedDeadlines: completed.filter(({ type }) => type === 'deadline')
  }
}

function hasPassedUnhandled(event: EventSummary, now: Date): boolean {
  return ['pending', 'overdue'].includes(getEventStatus(event, now))
}

function isMisplaced(event: EventSummary, stage: Stage, now: Date): boolean {
  return getEventStatus(event, now) === 'upcoming' && !fitsStage(event.type, stage)
}

function getActionStatus(situation: Situation): ActionStatus {
  const { stage, passedEvent, misplacedEvent, nextEvent, isStale } = situation
  if (passedEvent || misplacedEvent) return 'needs_action'
  if (stage === 'offer') return 'deciding'
  if (stage !== 'saved' && hasFailed(situation)) return 'needs_action'
  if (nextEvent) return 'scheduled'
  if (stage === 'saved') return 'deciding'
  return isStale ? 'stale' : 'waiting'
}

function suggest(situation: Situation): Suggestion {
  const { stage, passedEvent, misplacedEvent, nextEvent } = situation

  if (passedEvent) return suggestHandling(passedEvent)
  if (misplacedEvent) return suggestRelocating(misplacedEvent)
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

function suggestRelocating(event: EventSummary): Suggestion {
  return {
    reason: { kind: 'event_outside_stage', event },
    actions: [MOVE_TO_INTERVIEWING, { kind: 'cancel', eventId: event.id }]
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
  const { nextEvent, lastInterview, isStale } = situation

  const failed = suggestClosingAfterFailure(situation)
  if (failed) return failed

  if (lastInterview) {
    return {
      reason: { kind: 'interview_before_stage', event: lastInterview },
      actions: [MOVE_TO_INTERVIEWING]
    }
  }
  if (nextEvent) return { reason: { kind: 'event_upcoming', event: nextEvent }, actions: [] }
  return {
    reason: { kind: 'awaiting_reply' },
    actions: isStale
      ? [
          MOVE_TO_INTERVIEWING,
          { kind: 'move', stage: 'saved' },
          CLOSE_AS_GHOSTED,
          WAIT_ANOTHER_WEEK
        ]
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
