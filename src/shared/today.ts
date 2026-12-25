import { STAGES, type ApplicationSummary, type Stage } from './applications'
import {
  findConflicts,
  getEventStatus,
  getStartTime,
  groupByApplication,
  sortByStart,
  type EventStatus,
  type EventSummary
} from './events'
import {
  countStatuses,
  countUnhandledEvents,
  deriveGuidances,
  getGuidance,
  type ActionStatus,
  type Guidance
} from './guidance'
import { toLocalDate } from './local-date'

/** Days shown ahead, including today. */
export const AGENDA_DAYS = 7

export interface AgendaItem {
  event: EventSummary
  application: ApplicationSummary
  status: Extract<EventStatus, 'upcoming' | 'pending' | 'overdue'>
  conflicts: EventSummary[]
  /** Set when the application is closed but the event does not belong there. */
  guidance: Guidance | null
}

export interface AgendaDay {
  /** Local calendar date, `YYYY-MM-DD`. */
  date: string
  items: AgendaItem[]
}

/** Counts events regardless of the stage of their application. */
export interface Agenda {
  /** Every passed event that is still open, however old. */
  passed: AgendaItem[]
  /** Always `AGENDA_DAYS` entries, starting today. */
  days: AgendaDay[]
}

export interface GuidedApplication {
  application: ApplicationSummary
  guidance: Guidance
  /** Events that still need handling after the one in the guidance. */
  otherEventCount: number
}

export interface Today {
  stageCounts: Record<Stage, number>
  /** Excludes closed applications. */
  statusCounts: Record<ActionStatus, number>
  agenda: Agenda
  needsAction: GuidedApplication[]
  stale: GuidedApplication[]
}

export function getToday(
  applications: readonly ApplicationSummary[],
  events: readonly EventSummary[],
  now: Date
): Today {
  const eventsByApplication = groupByApplication(events)
  const guidances = deriveGuidances(applications, eventsByApplication, now)

  function findByStatus(status: ActionStatus): GuidedApplication[] {
    return applications.flatMap((application) => {
      const guidance = guidances.get(application.id)
      if (guidance?.status !== status) return []
      const ownEvents = eventsByApplication.get(application.id) ?? []
      const unhandledCount = countUnhandledEvents(application.stage, ownEvents, now)
      return [{ application, guidance, otherEventCount: Math.max(0, unhandledCount - 1) }]
    })
  }

  return {
    stageCounts: countStages(applications),
    statusCounts: countStatuses(applications, guidances),
    agenda: getAgenda(applications, events, now),
    needsAction: findByStatus('needs_action').sort(compareUrgency),
    stale: findByStatus('stale').sort(
      (left, right) =>
        Date.parse(left.application.lastActivityAt) - Date.parse(right.application.lastActivityAt)
    )
  }
}

function countStages(applications: readonly ApplicationSummary[]): Record<Stage, number> {
  const counts = Object.fromEntries(STAGES.map((stage) => [stage, 0])) as Record<Stage, number>
  for (const { stage } of applications) counts[stage] += 1
  return counts
}

function getAgenda(
  applications: readonly ApplicationSummary[],
  events: readonly EventSummary[],
  now: Date
): Agenda {
  const applicationsById = new Map(applications.map((item) => [item.id, item]))
  const passed: AgendaItem[] = []
  const days: AgendaDay[] = Array.from({ length: AGENDA_DAYS }, (_, offset) => ({
    date: toLocalDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset)),
    items: []
  }))
  const itemsByDate = new Map(days.map(({ date, items }) => [date, items]))
  const today = days[0].date

  for (const event of sortByStart(events)) {
    const status = getEventStatus(event, now)
    const application = applicationsById.get(event.applicationId)
    if (!application || status === 'completed' || status === 'cancelled') continue

    const startDate = toLocalDate(new Date(getStartTime(event.schedule)))
    // An event still in progress may have started on an earlier day.
    const date = startDate < today ? today : startDate
    const group = status === 'upcoming' ? itemsByDate.get(date) : passed
    group?.push({
      event,
      application,
      status,
      conflicts: findConflicts(event, events),
      guidance: application.stage === 'closed' ? getGuidance(application, [event], now) : null
    })
  }

  return { passed, days }
}

/** Failed interviews have no time to act by, so they follow everything that has one. */
function compareUrgency(left: GuidedApplication, right: GuidedApplication): number {
  return (
    Number(isInterviewFailed(left)) - Number(isInterviewFailed(right)) ||
    getEventTime(left) - getEventTime(right)
  )
}

function isInterviewFailed({ guidance }: GuidedApplication): boolean {
  return guidance.reason.kind === 'interview_failed'
}

function getEventTime({ guidance: { reason } }: GuidedApplication): number {
  return 'event' in reason ? getStartTime(reason.event.schedule) : Infinity
}
