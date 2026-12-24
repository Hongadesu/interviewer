import type { ApplicationDetail } from '@shared/applications'
import type { AppApi } from '@shared/ipc'
import { buildApplicationDetail } from '@/features/applications/story-fixtures'

/** An in-memory stand-in for the main process. */
export function createFakeApi(initial: Partial<ApplicationDetail>[] = []): AppApi {
  let applications = initial.map((item) => buildApplicationDetail(item))
  let nextId = 100
  const undoSnapshots = new Map<number, ApplicationDetail[]>()

  function find(id: number): ApplicationDetail {
    const application = applications.find((item) => item.id === id)
    if (!application) throw new Error('找不到這筆應徵')
    return application
  }

  return {
    applications: {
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
      move: async ({ id, stage, outcome = null, index = 0 }) => {
        const current = find(id)
        const before = applications
        const others = applications.filter((item) => item.id !== id)
        const next = others.filter((item) => item.stage === stage)[index]
        applications = others.toSpliced(next ? others.indexOf(next) : others.length, 0, {
          ...current,
          stage,
          outcome
        })
        if (current.stage === stage) return { stageChangeId: null }
        undoSnapshots.set(nextId, before)
        return { stageChangeId: nextId++ }
      },
      undoMove: async (_, stageChangeId) => {
        applications = undoSnapshots.get(stageChangeId)!
      },
      remove: async (id) => {
        applications = applications.filter((item) => item.id !== id)
      }
    }
  }
}
