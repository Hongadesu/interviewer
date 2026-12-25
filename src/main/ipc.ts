import { ipcMain } from 'electron'
import { IPC, type IpcChannel, type IpcResult } from '@shared/ipc'
import { AppError } from './app-error'
import type { ApplicationsRepository } from './db/applications'
import type { EventsRepository } from './db/events'
import type { FileTransfer } from './file-transfer'
import { parseCreateInput, parseMoveInput, parseUpdateInput } from './parse-application-input'
import {
  parseCreateEventInput,
  parseRecordResultInput,
  parseUpdateEventInput
} from './parse-event-input'
import { parseId, parseIds } from './parse-input'

export interface IpcServices {
  applications: ApplicationsRepository
  events: EventsRepository
  files: FileTransfer
}

export function registerIpc({ applications, events, files }: IpcServices): void {
  handle(IPC.applicationsList, () => applications.list())
  handle(IPC.applicationsGet, (id) => {
    const application = applications.get(parseId(id))
    if (!application) throw new AppError('找不到這筆應徵')
    return application
  })
  handle(IPC.applicationsCreate, (input) => applications.create(parseCreateInput(input)))
  handle(IPC.applicationsUpdate, (id, input) =>
    applications.update(parseId(id), parseUpdateInput(input))
  )
  handle(IPC.applicationsMove, (input) => applications.move(parseMoveInput(input)))
  handle(IPC.applicationsUndoMove, (applicationId, stageChangeId) =>
    applications.undoMove(parseId(applicationId), parseId(stageChangeId))
  )
  handle(IPC.applicationsRemove, (id) => applications.remove(parseId(id)))

  handle(IPC.eventsList, () => events.list())
  handle(IPC.eventsCreate, (input) => events.create(parseCreateEventInput(input)))
  handle(IPC.eventsUpdate, (id, input) => events.update(parseId(id), parseUpdateEventInput(input)))
  handle(IPC.eventsRecordResult, (id, input) =>
    events.recordResult(parseId(id), parseRecordResultInput(input))
  )
  handle(IPC.eventsComplete, (id) => events.complete(parseId(id)))
  handle(IPC.eventsCancel, (id) => events.cancel(parseId(id)))
  handle(IPC.eventsReopen, (id) => events.reopen(parseId(id)))
  handle(IPC.eventsRemove, (id) => events.remove(parseId(id)))
  handleAsync(IPC.eventsExport, async (ids) => files.exportEvents(parseIds(ids)))

  handleAsync(IPC.backupExport, files.exportBackup)
  handleAsync(IPC.backupChoose, files.chooseBackup)
  handle(IPC.backupRestore, files.restoreBackup)
  handle(IPC.backupHasRestorePoint, files.hasRestorePoint)
  handleAsync(IPC.backupOpenRestorePoints, files.openRestorePoints)
}

function handle(channel: IpcChannel, handler: (...args: unknown[]) => unknown): void {
  ipcMain.handle(channel, (_, ...args: unknown[]): IpcResult<unknown> => {
    try {
      return { ok: true, data: handler(...args) }
    } catch (error) {
      return toFailure(channel, error)
    }
  })
}

function handleAsync(channel: IpcChannel, handler: (...args: unknown[]) => Promise<unknown>): void {
  ipcMain.handle(channel, async (_, ...args: unknown[]): Promise<IpcResult<unknown>> => {
    try {
      return { ok: true, data: await handler(...args) }
    } catch (error) {
      return toFailure(channel, error)
    }
  })
}

function toFailure(channel: IpcChannel, error: unknown): IpcResult<never> {
  if (error instanceof AppError) return { ok: false, message: error.message }
  console.error(`[${channel}]`, error)
  return { ok: false, message: '發生未預期的錯誤，請再試一次' }
}
