import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationDetail, ApplicationSummary } from '@shared/applications'
import { IPC, type IpcChannel, type IpcResult } from '@shared/ipc'
import { openDatabase, type Db } from './db'
import { createApplicationsRepository } from './db/applications'
import { registerIpc } from './ipc'

type Handler = (event: unknown, ...args: unknown[]) => IpcResult<unknown>

const handlers = vi.hoisted(() => new Map<string, unknown>())
vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: unknown) => handlers.set(channel, handler) }
}))

function invoke(channel: IpcChannel, ...args: unknown[]): IpcResult<unknown> {
  return (handlers.get(channel) as Handler)({}, ...args)
}

describe('applications IPC', () => {
  const validInput = { company: 'Acme', title: 'Engineer', stage: 'saved' }
  let db: Db

  beforeEach(() => {
    db = openDatabase(':memory:')
    registerIpc(createApplicationsRepository(db))
  })
  afterEach(() => {
    db.close()
    vi.restoreAllMocks()
  })

  function list(): ApplicationSummary[] {
    return (invoke(IPC.applicationsList) as { data: ApplicationSummary[] }).data
  }

  it('should register a handler when a channel is declared', () => {
    expect([...handlers.keys()].sort()).toEqual(Object.values(IPC).sort())
  })

  it('given a created application, when each operation is invoked, then the stored data changes', () => {
    const created = invoke(IPC.applicationsCreate, validInput) as { data: ApplicationDetail }
    const { id } = created.data

    invoke(IPC.applicationsUpdate, id, { workMode: 'remote', notes: 'Referral' })
    const moved = invoke(IPC.applicationsMove, { id, stage: 'closed', outcome: 'rejected' })
    expect(invoke(IPC.applicationsGet, id)).toMatchObject({
      ok: true,
      data: { workMode: 'remote', notes: 'Referral', stage: 'closed', outcome: 'rejected' }
    })

    const { stageChangeId } = (moved as { data: { stageChangeId: number } }).data
    invoke(IPC.applicationsUndoMove, id, stageChangeId)
    expect(list()).toMatchObject([{ id, stage: 'saved', outcome: null }])

    invoke(IPC.applicationsRemove, id)
    expect(list()).toEqual([])
  })

  it.each<[IpcChannel, unknown[]]>([
    [IPC.applicationsGet, ['1']],
    [IPC.applicationsGet, [1.5]],
    [IPC.applicationsRemove, [undefined]],
    [IPC.applicationsCreate, [null]],
    [IPC.applicationsCreate, [{ ...validInput, company: 1 }]],
    [IPC.applicationsCreate, [{ ...validInput, stage: 'unknown' }]],
    [IPC.applicationsCreate, [{ ...validInput, stage: 'closed' }]],
    [IPC.applicationsCreate, [{ ...validInput, outcome: 'rejected' }]],
    [IPC.applicationsUpdate, [1, { workMode: 'office' }]],
    [IPC.applicationsUpdate, [1, { notes: null }]],
    [IPC.applicationsMove, [{ id: 1, stage: 'applied', index: -1 }]],
    [IPC.applicationsUndoMove, [1, null]]
  ])('should reject the request when %s receives %j', (channel, args) => {
    invoke(IPC.applicationsCreate, validInput)
    const before = list()

    expect(invoke(channel, ...args)).toEqual({ ok: false, message: '資料格式不正確' })
    expect(list()).toEqual(before)
  })

  it('should not apply unknown fields when an update contains them', () => {
    invoke(IPC.applicationsCreate, validInput)
    invoke(IPC.applicationsUpdate, 1, { stage: 'offer', location: 'Taipei' })
    expect(invoke(IPC.applicationsGet, 1)).toMatchObject({
      data: { stage: 'saved', location: 'Taipei' }
    })
  })

  it('should return the original message when the error is meant for the user', () => {
    expect(invoke(IPC.applicationsGet, 99)).toEqual({ ok: false, message: '找不到這筆應徵' })
    expect(invoke(IPC.applicationsCreate, { ...validInput, company: ' ' })).toEqual({
      ok: false,
      message: '公司不可為空'
    })
  })

  it('should hide technical details when an unexpected error occurs', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    db.exec('DROP TABLE stage_changes')

    expect(invoke(IPC.applicationsList)).toEqual({
      ok: false,
      message: '發生未預期的錯誤，請再試一次'
    })
    expect(log).toHaveBeenCalledOnce()
  })
})
