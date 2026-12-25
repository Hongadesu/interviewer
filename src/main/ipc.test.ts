import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ApplicationDetail, ApplicationSummary } from '@shared/applications'
import type { EventDetail } from '@shared/events'
import { IPC, type IpcChannel, type IpcResult } from '@shared/ipc'
import { openDatabase, type Db } from './db'
import { createApplicationsRepository } from './db/applications'
import { createBackupRepository } from './db/backup'
import { createEventsRepository } from './db/events'
import { createFileTransfer, type FileDialogs } from './file-transfer'
import { registerIpc } from './ipc'
import { createRestorePoints } from './restore-points'

type Handler = (event: unknown, ...args: unknown[]) => IpcResult<unknown>

const handlers = vi.hoisted(() => new Map<string, unknown>())
vi.mock('electron', () => ({
  ipcMain: { handle: (channel: string, handler: unknown) => handlers.set(channel, handler) }
}))

function invoke(channel: IpcChannel, ...args: unknown[]): IpcResult<unknown> {
  return (handlers.get(channel) as Handler)({}, ...args)
}

function register(db: Db, folder = '', dialogs: Partial<FileDialogs> = {}): void {
  const applications = createApplicationsRepository(db)
  const events = createEventsRepository(db, applications)
  const files = createFileTransfer({
    events,
    backup: createBackupRepository(db, applications),
    restorePoints: createRestorePoints(folder),
    dialogs: {
      chooseSavePath: async () => null,
      chooseFile: async () => null,
      openFolder: async () => undefined,
      ...dialogs
    }
  })
  registerIpc({ applications, events, files })
}

describe('applications IPC', () => {
  const validInput = { company: 'Acme', title: 'Engineer', stage: 'saved' }
  let db: Db

  beforeEach(() => {
    db = openDatabase(':memory:')
    register(db)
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
    [IPC.applicationsMove, [{ id: 1, stage: 'applied', cancelEventIds: [1] }]],
    [
      IPC.applicationsMove,
      [{ id: 1, stage: 'closed', outcome: 'rejected', cancelEventIds: ['1'] }]
    ],
    [IPC.applicationsMove, [{ id: 1, stage: 'closed', outcome: 'rejected', cancelEventIds: 1 }]],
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

describe('events IPC', () => {
  const application = { company: 'Acme', title: 'Engineer', stage: 'applied' }
  const allDay = { isAllDay: true, startsAt: '2026-12-31', endsAt: null, timeZone: null }
  const timed = {
    isAllDay: false,
    startsAt: '2026-01-05T06:00:00.000Z',
    endsAt: '2026-01-05T07:00:00.000Z',
    timeZone: 'Asia/Taipei'
  }
  const interview = { applicationId: 1, type: 'interview', schedule: timed }
  let db: Db

  beforeEach(() => {
    db = openDatabase(':memory:')
    register(db)
    invoke(IPC.applicationsCreate, application)
  })
  afterEach(() => db.close())

  function list(): unknown {
    return (invoke(IPC.eventsList) as { data: unknown }).data
  }

  it('given a created interview, when each operation is invoked, then the stored data changes', () => {
    const { data } = invoke(IPC.eventsCreate, {
      ...interview,
      interview: { round: 2, format: 'video' }
    }) as { data: EventDetail }
    const { id } = data

    invoke(IPC.eventsUpdate, id, { title: 'Manager', interview: { format: null } })
    expect(invoke(IPC.eventsRecordResult, id, { result: 'passed', review: 'Good' })).toMatchObject({
      data: { title: 'Manager', round: 2, result: 'passed', interview: { format: null } }
    })

    invoke(IPC.eventsReopen, id)
    invoke(IPC.eventsCancel, id)
    expect(list()).toMatchObject([{ id, result: null, cancelledAt: expect.any(String) }])

    invoke(IPC.eventsRemove, id)
    expect(list()).toEqual([])
  })

  it('given a new application, when a deadline is created and completed, then both are stored', () => {
    invoke(IPC.eventsCreate, {
      newApplication: { ...application, company: 'Globex' },
      type: 'deadline',
      schedule: allDay
    })
    invoke(IPC.eventsComplete, 1)
    expect(list()).toMatchObject([{ company: 'Globex', completedAt: expect.any(String) }])
  })

  it.each<[IpcChannel, unknown[]]>([
    [IPC.eventsCreate, [null]],
    [IPC.eventsCreate, [{ ...interview, applicationId: undefined }]],
    [IPC.eventsCreate, [{ ...interview, newApplication: application }]],
    [
      IPC.eventsCreate,
      [{ type: 'interview', schedule: timed, newApplication: { ...application, stage: 'x' } }]
    ],
    [IPC.eventsCreate, [{ ...interview, type: 'meeting' }]],
    [IPC.eventsCreate, [{ ...interview, schedule: undefined }]],
    [IPC.eventsCreate, [{ ...interview, schedule: { ...timed, isAllDay: 1 } }]],
    [IPC.eventsCreate, [{ ...interview, schedule: { ...timed, timeZone: null } }]],
    [IPC.eventsCreate, [{ ...interview, schedule: { ...allDay, endsAt: '2027-01-01' } }]],
    [IPC.eventsCreate, [{ ...interview, interview: { round: '1' } }]],
    [IPC.eventsUpdate, ['1', {}]],
    [IPC.eventsUpdate, [1, { title: null }]],
    [IPC.eventsUpdate, [1, { interview: { format: 'letter' } }]],
    [IPC.eventsRecordResult, [1, {}]],
    [IPC.eventsRecordResult, [1, { result: 'maybe' }]],
    [IPC.eventsComplete, [null]],
    [IPC.eventsCancel, [0]],
    [IPC.eventsReopen, [1.5]],
    [IPC.eventsRemove, [undefined]]
  ])('should reject the request when %s receives %j', (channel, args) => {
    invoke(IPC.eventsCreate, interview)
    const before = list()

    expect(invoke(channel, ...args)).toEqual({ ok: false, message: '資料格式不正確' })
    expect(list()).toEqual(before)
  })

  it('should not apply unknown fields when an update contains them', () => {
    invoke(IPC.eventsCreate, interview)
    invoke(IPC.eventsUpdate, 1, {
      type: 'deadline',
      completedAt: 'x',
      interview: { result: 'passed' }
    })
    expect(list()).toMatchObject([{ type: 'interview', completedAt: null, result: null }])
  })
})

describe('files IPC', () => {
  let db: Db
  let folder: string

  beforeEach(() => {
    db = openDatabase(':memory:')
    folder = mkdtempSync(join(tmpdir(), 'interviewer-ipc-'))
    const path = join(folder, 'file')
    register(db, join(folder, 'backups'), {
      chooseSavePath: async () => path,
      chooseFile: async () => path
    })
    invoke(IPC.applicationsCreate, { company: 'Acme', title: 'Engineer', stage: 'applied' })
  })
  afterEach(() => {
    db.close()
    rmSync(folder, { recursive: true })
  })

  it('given an exported backup, when the data changes and the backup is restored, then the earlier data returns', async () => {
    expect(await invoke(IPC.backupExport)).toEqual({ ok: true, data: true })
    invoke(IPC.applicationsRemove, 1)
    invoke(IPC.applicationsCreate, { company: 'Globex', title: 'Designer', stage: 'saved' })

    expect(await invoke(IPC.backupChoose)).toMatchObject({
      ok: true,
      data: { backup: { applications: 1 }, current: { applications: 1 } }
    })
    expect(invoke(IPC.backupRestore)).toMatchObject({ ok: true })

    expect(invoke(IPC.applicationsList)).toMatchObject({ data: [{ company: 'Acme' }] })
    expect(invoke(IPC.backupHasRestorePoint)).toEqual({ ok: true, data: true })
    expect(await invoke(IPC.backupOpenRestorePoints)).toMatchObject({ ok: true })
  })

  it('should return the reason when the chosen file cannot be used', async () => {
    writeFileSync(join(folder, 'file'), '{}')
    expect(await invoke(IPC.backupChoose)).toEqual({
      ok: false,
      message: '這不是 Interviewer 的備份檔'
    })
  })

  it('given an upcoming deadline, when it is exported, then a calendar file is written', async () => {
    invoke(IPC.eventsCreate, {
      applicationId: 1,
      type: 'deadline',
      schedule: { isAllDay: true, startsAt: '2999-12-31', endsAt: null, timeZone: null }
    })

    expect(await invoke(IPC.eventsExport, [1])).toEqual({ ok: true, data: 1 })
    expect(readFileSync(join(folder, 'file'), 'utf8')).toContain('DTSTART;VALUE=DATE:29991231')
  })

  it.each([[undefined], ['1'], [['1']], [[0]]])(
    'should reject the export when the ids are %j',
    async (ids) => {
      expect(await invoke(IPC.eventsExport, ids)).toEqual({
        ok: false,
        message: '資料格式不正確'
      })
    }
  )
})
