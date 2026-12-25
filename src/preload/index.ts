import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type AppApi, type IpcChannel, type IpcResult } from '@shared/ipc'

async function invoke<T>(channel: IpcChannel, ...args: unknown[]): Promise<T> {
  const result: IpcResult<T> = await ipcRenderer.invoke(channel, ...args)
  if (!result.ok) throw new Error(result.message)
  return result.data
}

// Never expose `ipcRenderer` itself; it would grant access to every channel.
const api: AppApi = {
  applications: {
    list: () => invoke(IPC.applicationsList),
    get: (id) => invoke(IPC.applicationsGet, id),
    create: (input) => invoke(IPC.applicationsCreate, input),
    update: (id, input) => invoke(IPC.applicationsUpdate, id, input),
    move: (input) => invoke(IPC.applicationsMove, input),
    undoMove: (applicationId, stageChangeId) =>
      invoke(IPC.applicationsUndoMove, applicationId, stageChangeId),
    remove: (id) => invoke(IPC.applicationsRemove, id)
  },
  events: {
    list: () => invoke(IPC.eventsList),
    create: (input) => invoke(IPC.eventsCreate, input),
    update: (id, input) => invoke(IPC.eventsUpdate, id, input),
    recordResult: (id, input) => invoke(IPC.eventsRecordResult, id, input),
    complete: (id) => invoke(IPC.eventsComplete, id),
    cancel: (id) => invoke(IPC.eventsCancel, id),
    reopen: (id) => invoke(IPC.eventsReopen, id),
    remove: (id) => invoke(IPC.eventsRemove, id),
    export: (ids) => invoke(IPC.eventsExport, ids)
  },
  backup: {
    export: () => invoke(IPC.backupExport),
    choose: () => invoke(IPC.backupChoose),
    restore: () => invoke(IPC.backupRestore),
    hasRestorePoint: () => invoke(IPC.backupHasRestorePoint),
    openRestorePoints: () => invoke(IPC.backupOpenRestorePoints)
  }
}

contextBridge.exposeInMainWorld('api', api)
