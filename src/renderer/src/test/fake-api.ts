import type { ApplicationDetail } from '@shared/applications'
import type { BackupCounts } from '@shared/backup'
import { getEventStatus, getNextRound, type EventDetail } from '@shared/events'
import type { AppApi } from '@shared/ipc'
import { buildApplicationDetail } from '@/features/applications/story-fixtures'

/** An in-memory stand-in for the main process. */
export function createFakeApi(
  initial: Partial<ApplicationDetail>[] = [],
  backup: Partial<ApplicationDetail>[] = []
): AppApi {
  let applications = initial.map((item) => buildApplicationDetail(item))
  let nextId = 100
  let hasRestorePoint = false
  const undoSnapshots = new Map<number, ApplicationDetail[]>()

  function find(id: number): ApplicationDetail {
    const application = applications.find((item) => item.id === id)
    if (!application) throw new Error('找不到這筆應徵')
    return application
  }

  function findEvent(id: number): EventDetail {
    const event = applications.flatMap(({ events }) => events).find((item) => item.id === id)
    if (!event) throw new Error('找不到這個行程')
    return event
  }

  function recordActivity(applicationId: number): void {
    const lastActivityAt = new Date().toISOString()
    applications = applications.map((item) =>
      item.id === applicationId ? { ...item, lastActivityAt } : item
    )
  }

  function storeEvents(applicationId: number, events: EventDetail[]): void {
    applications = applications.map((item) =>
      item.id === applicationId ? { ...item, events } : item
    )
  }

  function saveEvent(event: EventDetail): EventDetail {
    const { events } = find(event.applicationId)
    storeEvents(event.applicationId, [...events.filter(({ id }) => id !== event.id), event])
    return event
  }

  function count(items: ApplicationDetail[]): BackupCounts {
    return { applications: items.length, events: items.flatMap(({ events }) => events).length }
  }

  const applicationsApi: AppApi['applications'] = {
    list: async () => applications,
    get: async (id) => find(id),
    create: async ({ company, title, url = '', stage, outcome = null }) => {
      const created = buildApplicationDetail({
        id: nextId++,
        company,
        title,
        url,
        stage,
        outcome
      })
      applications = [created, ...applications]
      return created
    },
    update: async (id, changes) => {
      const updated = { ...find(id), ...changes }
      applications = applications.map((item) => (item.id === id ? updated : item))
      return updated
    },
    move: async ({ id, stage, outcome = null, index = 0, cancelEventIds = [] }) => {
      const current = find(id)
      const before = applications
      const others = applications.filter((item) => item.id !== id)
      const movedAt = new Date().toISOString()
      const next = others.filter((item) => item.stage === stage)[index]
      applications = others.toSpliced(next ? others.indexOf(next) : others.length, 0, {
        ...current,
        stage,
        outcome,
        ...(current.stage !== stage && { stageEnteredAt: movedAt, lastActivityAt: movedAt }),
        events: current.events.map((event) =>
          cancelEventIds.includes(event.id)
            ? { ...event, cancelledAt: new Date().toISOString() }
            : event
        )
      })
      if (current.stage === stage) return { stageChangeId: null }
      undoSnapshots.set(nextId, before)
      return { stageChangeId: nextId++ }
    },
    undoMove: async (_, stageChangeId) => {
      // Only the placement is restored, so later changes to the events are kept.
      applications = undoSnapshots.get(stageChangeId)!.map((item) => {
        const { id, stage, outcome, stageEnteredAt, lastActivityAt } = item
        const current = find(id)
        const hasLaterActivity = current.lastActivityAt !== current.stageEnteredAt
        return {
          ...current,
          stage,
          outcome,
          stageEnteredAt,
          lastActivityAt: hasLaterActivity ? current.lastActivityAt : lastActivityAt
        }
      })
    },
    remove: async (id) => {
      applications = applications.filter((item) => item.id !== id)
    }
  }

  return {
    applications: applicationsApi,
    events: {
      list: async () => applications.flatMap(({ events }) => events),
      create: async (input) => {
        const { type, title = '', schedule, interview } = input
        const application =
          'newApplication' in input
            ? await applicationsApi.create(input.newApplication)
            : find(input.applicationId)
        const round = interview?.round ?? getNextRound(application.events)
        const isInterview = type === 'interview'
        recordActivity(application.id)
        return saveEvent({
          id: nextId++,
          applicationId: application.id,
          company: application.company,
          applicationTitle: application.title,
          type,
          title,
          schedule,
          completedAt: null,
          cancelledAt: null,
          round: isInterview ? round : null,
          result: null,
          format: isInterview ? (interview?.format ?? null) : null,
          location: isInterview ? (interview?.location ?? '') : null,
          interview: isInterview
            ? {
                format: null,
                location: '',
                interviewers: '',
                preparationNotes: '',
                review: '',
                ...interview,
                round
              }
            : null
        })
      },
      update: async (id, { interview: changes, ...fields }) => {
        const event = findEvent(id)
        const interview = event.interview && { ...event.interview, ...changes }
        return saveEvent({
          ...event,
          ...fields,
          interview,
          round: interview?.round ?? null,
          format: interview?.format ?? null,
          location: interview?.location ?? null
        })
      },
      recordResult: async (id, { result, review }) => {
        const event = findEvent(id)
        recordActivity(event.applicationId)
        return saveEvent({
          ...event,
          result,
          completedAt: new Date().toISOString(),
          interview: event.interview && {
            ...event.interview,
            review: review ?? event.interview.review
          }
        })
      },
      complete: async (id) => {
        const event = findEvent(id)
        recordActivity(event.applicationId)
        return saveEvent({ ...event, completedAt: new Date().toISOString() })
      },
      cancel: async (id) => saveEvent({ ...findEvent(id), cancelledAt: new Date().toISOString() }),
      reopen: async (id) =>
        saveEvent({ ...findEvent(id), completedAt: null, cancelledAt: null, result: null }),
      remove: async (id) => {
        const { applicationId } = findEvent(id)
        storeEvents(
          applicationId,
          find(applicationId).events.filter((event) => event.id !== id)
        )
      },
      export: async (ids) =>
        ids.filter((id) => getEventStatus(findEvent(id), new Date()) === 'upcoming').length
    },
    backup: {
      export: async () => true,
      choose: async () => ({
        exportedAt: new Date().toISOString(),
        backup: count(backup.map((item) => buildApplicationDetail(item))),
        current: count(applications)
      }),
      restore: async () => {
        hasRestorePoint ||= applications.length > 0
        applications = backup.map((item) => buildApplicationDetail(item))
        undoSnapshots.clear()
      },
      hasRestorePoint: async () => hasRestorePoint,
      openRestorePoints: async () => undefined
    }
  }
}
