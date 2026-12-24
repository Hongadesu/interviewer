import { contextBridge } from 'electron'
import type { AppApi } from '@shared/ipc'

// Never expose `ipcRenderer` itself; it would grant access to every channel.
const api: AppApi = {}

contextBridge.exposeInMainWorld('api', api)
