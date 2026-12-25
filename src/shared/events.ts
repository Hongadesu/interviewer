import type { CreateApplicationInput } from './applications'
import { parseLocalDate, toLocalDate } from './local-date'

export const EVENT_TYPES = ['interview', 'assessment', 'deadline', 'follow_up'] as const
export type EventType = (typeof EVENT_TYPES)[number]

export const INTERVIEW_FORMATS = ['onsite', 'video', 'phone'] as const
export type InterviewFormat = (typeof INTERVIEW_FORMATS)[number]

export const INTERVIEW_RESULTS = ['passed', 'failed', 'waiting'] as const
export type InterviewResult = (typeof INTERVIEW_RESULTS)[number]

export interface AllDaySchedule {
  isAllDay: true
  /** Calendar date without a time zone, `YYYY-MM-DD`. */
  startsAt: string
  endsAt: null
  timeZone: null
}

export interface TimedSchedule {
  isAllDay: false
  /** ISO 8601, UTC. */
  startsAt: string
  /** ISO 8601, UTC. Required for interviews and assessments, `null` for the other types. */
  endsAt: string | null
  /** IANA time zone in which the event was scheduled. */
  timeZone: string
}

export type EventSchedule = AllDaySchedule | TimedSchedule

export interface EventSummary {
  id: number
  applicationId: number
  company: string
  applicationTitle: string
  type: EventType
  /** Empty when the user did not name the event. */
  title: string
  schedule: EventSchedule
  /** ISO 8601, UTC. */
  completedAt: string | null
  /** ISO 8601, UTC. */
  cancelledAt: string | null
  /** `null` unless the event is an interview. */
  round: number | null
  result: InterviewResult | null
  format: InterviewFormat | null
  /** Meeting link or address; `null` unless the event is an interview. */
  location: string | null
}

export interface InterviewFields {
  round: number
  format: InterviewFormat | null
  /** Meeting link or address. */
  location: string
  interviewers: string
  preparationNotes: string
  review: string
}

export interface EventDetail extends EventSummary {
  /** `null` unless the event is an interview. */
  interview: InterviewFields | null
}

export type CreateEventInput = {
  type: EventType
  title?: string
  schedule: EventSchedule
  /** Interviews only; the round defaults to the next one. */
  interview?: Partial<InterviewFields>
} & ({ applicationId: number } | { newApplication: CreateApplicationInput })

export interface UpdateEventInput {
  title?: string
  schedule?: EventSchedule
  interview?: Partial<InterviewFields>
}

export interface RecordResultInput {
  result: InterviewResult
  review?: string
}

/** `pending` awaits a result or completion; `overdue` applies to deadlines and follow-ups. */
export type EventStatus = 'upcoming' | 'pending' | 'overdue' | 'completed' | 'cancelled'

export function hasDuration(type: EventType): boolean {
  return type === 'interview' || type === 'assessment'
}

export function getEventStatus(
  event: Pick<EventSummary, 'type' | 'schedule' | 'completedAt' | 'cancelledAt'>,
  now: Date
): EventStatus {
  const { type, schedule, completedAt, cancelledAt } = event
  if (cancelledAt) return 'cancelled'
  if (completedAt) return 'completed'

  const hasPassed = schedule.isAllDay
    ? toLocalDate(now) > schedule.startsAt
    : now >= new Date(schedule.endsAt ?? schedule.startsAt)
  if (!hasPassed) return 'upcoming'
  return hasDuration(type) ? 'pending' : 'overdue'
}

/** All-day events start at local midnight. */
export function getStartTime(schedule: EventSchedule): number {
  const { isAllDay, startsAt } = schedule
  return (isAllDay ? parseLocalDate(startsAt) : new Date(startsAt)).getTime()
}

export function sortByStart<T extends Pick<EventSummary, 'schedule'>>(events: readonly T[]): T[] {
  return [...events].sort(
    (left, right) => getStartTime(left.schedule) - getStartTime(right.schedule)
  )
}

export function groupByApplication(events: readonly EventSummary[]): Map<number, EventSummary[]> {
  const groups = new Map<number, EventSummary[]>()
  for (const event of events) {
    const group = groups.get(event.applicationId)
    if (group) group.push(event)
    else groups.set(event.applicationId, [event])
  }
  return groups
}

export function findNextEvent<
  T extends Pick<EventSummary, 'type' | 'schedule' | 'completedAt' | 'cancelledAt'>
>(events: readonly T[], now: Date): T | undefined {
  return sortByStart(events.filter((event) => getEventStatus(event, now) === 'upcoming'))[0]
}

/** Finds the events that overlap the target, which may not have been saved yet. */
export function findConflicts<T extends Pick<EventSummary, 'id' | 'schedule' | 'cancelledAt'>>(
  target: { id?: number; schedule: EventSchedule; cancelledAt?: string | null },
  events: readonly T[]
): T[] {
  if (target.cancelledAt) return []
  return events.filter(
    ({ id, schedule, cancelledAt }) =>
      id !== target.id && !cancelledAt && isOverlapping(target.schedule, schedule)
  )
}

// UTC ISO strings sort chronologically, which avoids parsing dates for every pair.
function isOverlapping(left: EventSchedule, right: EventSchedule): boolean {
  if (left.endsAt === null || right.endsAt === null) return false
  return left.startsAt < right.endsAt && right.startsAt < left.endsAt
}

export function getNextRound(
  events: readonly Pick<EventSummary, 'round' | 'cancelledAt'>[]
): number {
  return (
    Math.max(0, ...events.map(({ round, cancelledAt }) => (cancelledAt ? 0 : (round ?? 0)))) + 1
  )
}
