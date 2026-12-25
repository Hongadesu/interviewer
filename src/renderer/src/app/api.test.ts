import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationDetail, ApplicationSummary, Stage } from '@shared/applications'
import { api } from './api'
import { createFakeApi } from '@/test/fake-api'
import { createStore, type AppStore } from './store'

describe('applications api', () => {
  let store: AppStore
  let stored: ApplicationDetail[]

  function build(id: number, stage: Stage = 'saved'): ApplicationDetail {
    const timestamp = '2026-12-01T00:00:00.000Z'
    return {
      id,
      company: `Company ${id}`,
      title: 'Engineer',
      stage,
      outcome: null,
      stageEnteredAt: timestamp,
      lastActivityAt: timestamp,
      url: '',
      location: '',
      workMode: null,
      salary: '',
      source: '',
      description: '',
      notes: '',
      createdAt: timestamp,
      updatedAt: timestamp,
      stageChanges: [],
      events: []
    }
  }

  function patchStored(id: number, changes: Partial<ApplicationDetail>): ApplicationDetail {
    stored = stored.map((item) => (item.id === id ? { ...item, ...changes } : item))
    return stored.find((item) => item.id === id)!
  }

  function cachedList(): ApplicationSummary[] {
    return api.endpoints.getApplications.select()(store.getState()).data!
  }

  function cachedDetail(id: number): ApplicationDetail | undefined {
    return api.endpoints.getApplication.select(id)(store.getState()).data
  }

  beforeEach(async () => {
    stored = [build(1), build(2)]
    window.api = {
      applications: {
        list: vi.fn(async () => stored),
        get: vi.fn(async (id) => stored.find((item) => item.id === id)!),
        create: vi.fn(async (input) => {
          const created = { ...build(3), company: input.company }
          stored = [created, ...stored]
          return created
        }),
        update: vi.fn(async (id, changes) => patchStored(id, changes)),
        move: vi.fn(async ({ id, stage }) => {
          patchStored(id, { stage })
          return { stageChangeId: 7 }
        }),
        undoMove: vi.fn(async (id) => {
          patchStored(id, { stage: 'saved' })
        }),
        remove: vi.fn(async (id) => {
          stored = stored.filter((item) => item.id !== id)
        })
      },
      events: createFakeApi().events,
      backup: createFakeApi().backup
    }
    store = createStore()
    await store.dispatch(api.endpoints.getApplications.initiate())
    await store.dispatch(api.endpoints.getApplication.initiate(1))
  })

  it('should refresh the list when an application is created', async () => {
    await store.dispatch(
      api.endpoints.createApplication.initiate({
        company: 'Acme',
        title: 'Engineer',
        stage: 'saved'
      })
    )
    await vi.waitFor(() => expect(cachedList()[0].company).toBe('Acme'))
  })

  it('should refresh the list and detail when an application is updated', async () => {
    await store.dispatch(
      api.endpoints.updateApplication.initiate({ id: 1, changes: { company: 'Renamed' } })
    )
    await vi.waitFor(() => {
      expect(cachedList()[0].company).toBe('Renamed')
      expect(cachedDetail(1)!.company).toBe('Renamed')
    })
  })

  it('should update the list immediately when a move is still pending', async () => {
    const pending = Promise.withResolvers<{ stageChangeId: number }>()
    vi.mocked(window.api.applications.move).mockReturnValue(pending.promise)

    const move = store.dispatch(api.endpoints.moveApplication.initiate({ id: 1, stage: 'applied' }))
    expect(cachedList().find(({ id }) => id === 1)!.stage).toBe('applied')

    patchStored(1, { stage: 'applied' })
    pending.resolve({ stageChangeId: 7 })
    await expect(move.unwrap()).resolves.toEqual({ stageChangeId: 7 })
    await vi.waitFor(() => expect(cachedDetail(1)!.stage).toBe('applied'))
  })

  it('should restore the previous order when a move fails', async () => {
    const before = cachedList()
    const failure = Promise.withResolvers<never>()
    vi.mocked(window.api.applications.move).mockReturnValue(failure.promise)
    // Keeps the refetch from masking a missing rollback.
    vi.mocked(window.api.applications.list).mockReturnValue(new Promise(() => undefined))

    const move = store.dispatch(
      api.endpoints.moveApplication.initiate({ id: 1, stage: 'saved', index: 1 })
    )
    expect(cachedList().map(({ id }) => id)).toEqual([2, 1])

    failure.reject(new Error('Disk failure'))
    await expect(move.unwrap()).rejects.toMatchObject({ message: 'Disk failure' })
    await vi.waitFor(() => expect(cachedList()).toEqual(before))
  })

  it('should refresh the list and detail when a move is undone', async () => {
    await store.dispatch(api.endpoints.moveApplication.initiate({ id: 1, stage: 'applied' }))
    await vi.waitFor(() => expect(cachedDetail(1)!.stage).toBe('applied'))

    await store.dispatch(
      api.endpoints.undoMoveApplication.initiate({ applicationId: 1, stageChangeId: 7 })
    )
    await vi.waitFor(() => {
      expect(cachedList()[0].stage).toBe('saved')
      expect(cachedDetail(1)!.stage).toBe('saved')
    })
  })

  it('should not refetch the detail when its application is deleted', async () => {
    await store.dispatch(api.endpoints.deleteApplication.initiate(1))
    await vi.waitFor(() => expect(cachedList().map(({ id }) => id)).toEqual([2]))
    expect(window.api.applications.get).toHaveBeenCalledOnce()
  })
})
