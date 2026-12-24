import { ipcMain } from 'electron'
import { IPC, type IpcChannel, type IpcResult } from '@shared/ipc'
import { AppError } from './app-error'
import type { ApplicationsRepository } from './db/applications'
import {
  parseCreateInput,
  parseId,
  parseMoveInput,
  parseUpdateInput
} from './parse-application-input'

export function registerIpc(applications: ApplicationsRepository): void {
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
}

function handle(channel: IpcChannel, handler: (...args: unknown[]) => unknown): void {
  ipcMain.handle(channel, (_, ...args: unknown[]): IpcResult<unknown> => {
    try {
      return { ok: true, data: handler(...args) }
    } catch (error) {
      if (error instanceof AppError) return { ok: false, message: error.message }
      console.error(`[${channel}]`, error)
      return { ok: false, message: '發生未預期的錯誤，請再試一次' }
    }
  })
}
