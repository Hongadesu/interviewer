import type { Stage } from '@shared/applications'
import type { EventSchedule, EventSummary, EventType } from '@shared/events'
import type { ActionStatus } from '@shared/guidance'
import { getToday, type Agenda } from '@shared/today'
import { buildApplication } from '@/features/applications/story-fixtures'
import { buildEvent, CALENDAR_EVENTS, STORY_NOW } from '@/features/events/story-fixtures'

export const STAGE_COUNTS: Record<Stage, number> = {
  saved: 3,
  applied: 8,
  interviewing: 4,
  offer: 1,
  closed: 12
}

export const STATUS_COUNTS: Record<ActionStatus, number> = {
  needs_action: 3,
  deciding: 2,
  scheduled: 3,
  stale: 2,
  waiting: 6
}

/** Gives every event an application of its own. */
export function buildAgenda(
  events: EventSummary[],
  now = STORY_NOW,
  stage: Stage = 'interviewing'
): Agenda {
  const applications = events.map(({ id, company }) => buildApplication({ id, company, stage }))
  const ownedEvents = events.map((event) => ({ ...event, applicationId: event.id }))
  return getToday(applications, ownedEvents, now).agenda
}

/** Schedules one hour-long event per type, back to back, `dayOffset` days from `now`. */
export function buildDay(dayOffset: number, types: EventType[], now = STORY_NOW): EventSummary[] {
  return types.map((type, index) => {
    const startsAt = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + dayOffset,
      12 + index
    )
    const hasEnd = type === 'interview' || type === 'assessment'
    const schedule: EventSchedule = {
      isAllDay: false,
      startsAt: startsAt.toISOString(),
      endsAt: hasEnd ? new Date(startsAt.getTime() + 3_600_000).toISOString() : null,
      timeZone: 'Asia/Taipei'
    }
    return buildEvent({ id: startsAt.getTime(), type, schedule })
  })
}

export const AGENDA = buildAgenda(CALENDAR_EVENTS)
