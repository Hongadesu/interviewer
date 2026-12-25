import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationDetail } from '@shared/applications'
import type { EventSchedule, EventSummary } from '@shared/events'
import { createFakeApi } from '@/test/fake-api'
import { api, type EventKey } from './api'
import { createStore, type AppStore } from './store'

const SCHEDULE: EventSchedule = {
  isAllDay: false,
  startsAt: '2026-12-28T06:00:00.000Z',
  endsAt: '2026-12-28T07:00:00.000Z',
  timeZone: 'Asia/Taipei'
}
const LATER: EventSchedule = {
  ...SCHEDULE,
  startsAt: '2026-12-29T06:00:00.000Z',
  endsAt: '2026-12-29T07:00:00.000Z'
}

describe('events api', () => {
  let store: AppStore
  let key: EventKey

  function cachedEvents(): EventSummary[] {
    return api.endpoints.getEvents.select()(store.getState()).data!
  }

  function cachedDetail(): ApplicationDetail {
    return api.endpoints.getApplication.select(1)(store.getState()).data!
  }

  async function expectEverywhere(expected: Partial<EventSummary>[]): Promise<void> {
    await vi.waitFor(() => {
      expect(cachedEvents()).toMatchObject(expected)
      expect(cachedDetail().events).toMatchObject(expected)
    })
  }

  beforeEach(async () => {
    window.api = createFakeApi([{ id: 1, company: 'Acme' }])
    const { id } = await window.api.events.create({
      applicationId: 1,
      type: 'interview',
      schedule: SCHEDULE
    })
    key = { id, applicationId: 1 }
    vi.spyOn(window.api.applications, 'list')
    vi.spyOn(window.api.applications, 'get')

    store = createStore()
    await store.dispatch(api.endpoints.getApplications.initiate())
    await store.dispatch(api.endpoints.getApplication.initiate(1))
    await store.dispatch(api.endpoints.getEvents.initiate())
  })

  it('should refresh the events, board, and detail when an event is created', async () => {
    await store.dispatch(
      api.endpoints.createEvent.initiate({ applicationId: 1, type: 'interview', schedule: LATER })
    )
    await expectEverywhere([{ round: 1 }, { round: 2 }])
    expect(window.api.applications.list).toHaveBeenCalledTimes(2)
  })

  it('should show the new application when it is created together with an event', async () => {
    await store.dispatch(
      api.endpoints.createEvent.initiate({
        newApplication: { company: 'Globex', title: 'Designer', stage: 'interviewing' },
        type: 'interview',
        schedule: LATER
      })
    )
    await vi.waitFor(() => {
      const applications = api.endpoints.getApplications.select()(store.getState()).data!
      expect(applications.map(({ company }) => company)).toEqual(['Globex', 'Acme'])
      expect(cachedEvents()).toHaveLength(2)
    })
  })

  it('should update the events and detail immediately when rescheduling is still pending', async () => {
    const pending = Promise.withResolvers<never>()
    vi.spyOn(window.api.events, 'update').mockReturnValue(pending.promise)

    void store.dispatch(
      api.endpoints.updateEvent.initiate({ ...key, changes: { schedule: LATER } })
    )

    expect(cachedEvents()[0].schedule).toEqual(LATER)
    expect(cachedDetail().events[0].schedule).toEqual(LATER)
  })

  it('should restore the previous schedule when rescheduling fails', async () => {
    const failure = Promise.withResolvers<never>()
    vi.spyOn(window.api.events, 'update').mockReturnValue(failure.promise)
    // Keeps the refetch from masking a missing rollback.
    vi.spyOn(window.api.events, 'list').mockReturnValue(new Promise(() => undefined))
    vi.mocked(window.api.applications.get).mockReturnValue(new Promise(() => undefined))

    const update = store.dispatch(
      api.endpoints.updateEvent.initiate({ ...key, changes: { schedule: LATER } })
    )
    expect(cachedEvents()[0].schedule).toEqual(LATER)

    failure.reject(new Error('Disk failure'))
    await expect(update.unwrap()).rejects.toMatchObject({ message: 'Disk failure' })
    await expectEverywhere([{ schedule: SCHEDULE }])
  })

  it('should refresh the events and detail when an event is updated', async () => {
    await store.dispatch(
      api.endpoints.updateEvent.initiate({
        ...key,
        changes: { title: 'Manager', schedule: LATER, interview: { round: 3 } }
      })
    )
    await expectEverywhere([{ title: 'Manager', schedule: LATER, round: 3 }])
  })

  it('should refresh the events and detail when the meeting link is edited', async () => {
    await expectEverywhere([{ format: null, location: '' }])

    const interview = { format: 'video', location: 'https://meet.example.com' } as const
    await store.dispatch(api.endpoints.updateEvent.initiate({ ...key, changes: { interview } }))

    await expectEverywhere([interview])
    expect(cachedDetail().events[0].interview).toMatchObject(interview)
  })

  it('should refresh the events and detail when a result is recorded and reopened', async () => {
    await store.dispatch(
      api.endpoints.recordInterviewResult.initiate({ ...key, result: 'waiting', review: 'Good' })
    )
    await expectEverywhere([{ result: 'waiting', completedAt: expect.any(String) }])
    expect(cachedDetail().events[0].interview!.review).toBe('Good')

    await store.dispatch(api.endpoints.reopenEvent.initiate(key))
    await expectEverywhere([{ result: null, completedAt: null }])
  })

  it('should refresh the events and detail when an event is completed, cancelled, or deleted', async () => {
    const assessment = await store
      .dispatch(
        api.endpoints.createEvent.initiate({
          applicationId: 1,
          type: 'assessment',
          schedule: LATER
        })
      )
      .unwrap()

    await store.dispatch(
      api.endpoints.completeEvent.initiate({ id: assessment.id, applicationId: 1 })
    )
    await expectEverywhere([{ completedAt: null }, { completedAt: expect.any(String) }])

    await store.dispatch(
      api.endpoints.deleteEvent.initiate({ id: assessment.id, applicationId: 1 })
    )
    await expectEverywhere([{ id: key.id }])
    expect(cachedEvents()).toHaveLength(1)

    await store.dispatch(api.endpoints.cancelEvent.initiate(key))
    await expectEverywhere([{ cancelledAt: expect.any(String) }])
  })

  it('should refresh the events, board, and detail when closing cancels an event', async () => {
    const { stageChangeId } = await store
      .dispatch(
        api.endpoints.moveApplication.initiate({
          id: 1,
          stage: 'closed',
          outcome: 'withdrawn',
          cancelEventIds: [key.id]
        })
      )
      .unwrap()
    await expectEverywhere([{ cancelledAt: expect.any(String) }])
    expect(cachedDetail().stage).toBe('closed')

    await store.dispatch(
      api.endpoints.undoMoveApplication.initiate({
        applicationId: 1,
        stageChangeId: stageChangeId!
      })
    )
    await vi.waitFor(() => expect(cachedDetail().stage).not.toBe('closed'))
    await expectEverywhere([{ cancelledAt: expect.any(String) }])
  })

  it('should refetch the events when the application is renamed or deleted', async () => {
    const list = vi.spyOn(window.api.events, 'list')

    await store.dispatch(
      api.endpoints.updateApplication.initiate({ id: 1, changes: { company: 'Renamed' } })
    )
    await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(1))

    await store.dispatch(api.endpoints.deleteApplication.initiate(1))
    await vi.waitFor(() => expect(cachedEvents()).toEqual([]))
    expect(window.api.applications.get).toHaveBeenCalledOnce()
  })
})
