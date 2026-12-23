import { contextBridge, ipcRenderer } from 'electron'
import { IPC, type AppApi } from '@shared/ipc'

// Never expose `ipcRenderer` itself; it would grant access to every channel.
const api: AppApi = {
  notes: {
    list: () => ipcRenderer.invoke(IPC.notesList),
    create: (input) => ipcRenderer.invoke(IPC.notesCreate, input),
    remove: (id) => ipcRenderer.invoke(IPC.notesRemove, id)
  }
}

contextBridge.exposeInMainWorld('api', api)
