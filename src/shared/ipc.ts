export interface Note {
  id: number
  title: string
  content: string
  createdAt: string
}

export interface CreateNoteInput {
  title: string
  content: string
}

export interface AppApi {
  notes: {
    list: () => Promise<Note[]>
    create: (input: CreateNoteInput) => Promise<Note>
    remove: (id: number) => Promise<void>
  }
}

export const IPC = {
  notesList: 'notes:list',
  notesCreate: 'notes:create',
  notesRemove: 'notes:remove'
} as const
