import { ipcMain } from 'electron'
import { IPC, type CreateNoteInput } from '@shared/ipc'
import type { NotesRepository } from './db/notes'

export function registerIpc(notes: NotesRepository): void {
  ipcMain.handle(IPC.notesList, () => notes.list())
  ipcMain.handle(IPC.notesCreate, (_, input: CreateNoteInput) => notes.create(input))
  ipcMain.handle(IPC.notesRemove, (_, id: number) => notes.remove(id))
}
