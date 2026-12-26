import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationSummary, Stage } from '@shared/applications'
import { api } from '@/app/api'
import { createStore, type AppStore } from '@/app/store'
import { createFakeApi } from '@/test/fake-api'
import { canStart, findRecentApplication, GUIDE_IDS, type GuideId } from './guides'
import { guideSelected, guideStopped, selectOnboarding } from './onboarding-slice'

const { getApplications, createApplication, moveApplication, deleteApplication, createEvent } =
  api.endpoints

let store: AppStore

function buildApplication(id: number, stage: Stage, day = 1): ApplicationSummary {
  const at = new Date(Date.UTC(2026, 0, day)).toISOString()
  return {
    id,
    company: `Company ${id}`,
    title: 'Engineer',
    stage,
    outcome: stage === 'closed' ? 'rejected' : null,
    stageEnteredAt: at,
    lastActivityAt: at
  }
}

async function open(...applications: ApplicationSummary[]): Promise<void> {
  window.api = createFakeApi(applications)
  store = createStore()
  await store.dispatch(getApplications.initiate())
}

function select(id: GuideId): void {
  const { data = [] } = getApplications.select()(store.getState())
  store.dispatch(guideSelected({ id, applications: data }))
}

function getGuide(): Pick<ReturnType<typeof selectOnboarding>, 'active' | 'next'> {
  const { active, next } = selectOnboarding(store.getState())
  return { active, next }
}

const NONE = { active: null, next: null }

describe('canStart', () => {
  it.each<[string, ApplicationSummary[], GuideId[]]>([
    ['there is no application', [], ['record']],
    ['every application is closed', [buildApplication(1, 'closed')], ['record']],
    ['an application is only saved', [buildApplication(1, 'saved')], [...GUIDE_IDS]],
    [
      'one of the applications is active',
      [buildApplication(1, 'closed'), buildApplication(2, 'offer')],
      [...GUIDE_IDS]
    ]
  ])('should allow only the guides that can be followed when %s', (_, applications, expected) => {
    expect(GUIDE_IDS.filter((id) => canStart(id, applications))).toEqual(expected)
  })
})

describe('findRecentApplication', () => {
  it('should skip closed applications when picking the latest activity', () => {
    const applications = [
      buildApplication(1, 'applied', 2),
      buildApplication(2, 'saved', 5),
      buildApplication(3, 'closed', 9)
    ]
    expect(findRecentApplication(applications)?.id).toBe(2)
  })

  it('should find nothing when every application is closed', () => {
    expect(findRecentApplication([buildApplication(1, 'closed')])).toBeUndefined()
  })
})

describe('onboarding', () => {
  beforeEach(() => open(buildApplication(1, 'saved'), buildApplication(2, 'applied', 3)))

  it('should start the chosen guide when an application is active', () => {
    select('progress')
    expect(getGuide()).toEqual({ active: 'progress', next: null })
    expect(selectOnboarding(store.getState()).applicationId).toBe(2)
  })

  it('should start the same guide again when it is chosen after being completed', async () => {
    select('progress')
    const { runId } = selectOnboarding(store.getState())
    await store.dispatch(moveApplication.initiate({ id: 2, stage: 'interviewing' }))
    expect(getGuide()).toEqual(NONE)

    select('progress')
    expect(getGuide().active).toBe('progress')
    expect(selectOnboarding(store.getState()).runId).toBeGreaterThan(runId)
  })

  it('should keep guiding when only the order within a stage changes', async () => {
    select('progress')
    await store.dispatch(moveApplication.initiate({ id: 1, stage: 'saved' }))
    expect(getGuide().active).toBe('progress')
  })

  it('should finish scheduling when an event is created', async () => {
    select('schedule')
    await store.dispatch(
      createEvent.initiate({
        type: 'interview',
        applicationId: 1,
        schedule: {
          isAllDay: false,
          startsAt: '2027-01-01T02:00:00.000Z',
          endsAt: '2027-01-01T03:00:00.000Z',
          timeZone: 'Asia/Taipei'
        }
      })
    )
    expect(getGuide()).toEqual(NONE)
  })

  it('should stop when the pointed out application is deleted', async () => {
    select('progress')
    await store.dispatch(deleteApplication.initiate(2))
    await vi.waitFor(() => expect(getGuide()).toEqual(NONE))
  })

  it('should keep guiding when another application is deleted', async () => {
    select('progress')
    await store.dispatch(deleteApplication.initiate(1))
    await vi.waitFor(() => expect(getApplications.select()(store.getState()).data).toHaveLength(1))
    expect(getGuide().active).toBe('progress')
  })

  it.each([
    ['deleted', () => deleteApplication.initiate(1)],
    ['closed', () => moveApplication.initiate({ id: 1, stage: 'closed', outcome: 'withdrawn' })]
  ])('should stop when the last active application is %s', async (_, change) => {
    await open(buildApplication(1, 'applied'))
    select('schedule')
    await store.dispatch(change() as ReturnType<typeof deleteApplication.initiate>)
    await vi.waitFor(() => expect(getGuide()).toEqual(NONE))
  })

  it('should stop when the applications cannot be loaded', async () => {
    select('schedule')
    vi.spyOn(window.api.applications, 'list').mockRejectedValueOnce(new Error('Disk failure'))
    await store.dispatch(getApplications.initiate(undefined, { forceRefetch: true }))
    expect(getGuide()).toEqual(NONE)
  })

  it('should keep guiding when the applications are read from the cache', async () => {
    select('schedule')
    await store.dispatch(getApplications.initiate())
    expect(getGuide().active).toBe('schedule')
  })
})

describe('onboarding without an active application', () => {
  beforeEach(() => open(buildApplication(1, 'closed')))

  it('should continue with the chosen guide when an application has been recorded', async () => {
    select('progress')
    expect(getGuide()).toEqual({ active: 'record', next: 'progress' })

    await store.dispatch(
      createApplication.initiate({ company: 'Acme', title: 'Engineer', stage: 'saved' })
    )
    expect(getGuide()).toEqual({ active: 'progress', next: null })
    expect(selectOnboarding(store.getState()).applicationId).toBe(100)
  })

  it('should stop when the recorded application is already closed', async () => {
    select('schedule')
    await store.dispatch(
      createApplication.initiate({
        company: 'Acme',
        title: 'Engineer',
        stage: 'closed',
        outcome: 'rejected'
      })
    )
    expect(getGuide()).toEqual(NONE)
  })

  it('should not continue when the guide was stopped before recording', async () => {
    select('schedule')
    store.dispatch(guideStopped())
    await store.dispatch(
      createApplication.initiate({ company: 'Acme', title: 'Engineer', stage: 'saved' })
    )
    expect(getGuide()).toEqual(NONE)
  })

  it('should finish when recording was the chosen guide', async () => {
    select('record')
    await store.dispatch(
      createApplication.initiate({ company: 'Acme', title: 'Engineer', stage: 'saved' })
    )
    expect(getGuide()).toEqual(NONE)
  })
})
