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
  }
}

contextBridge.exposeInMainWorld('api', api)
