import type { CreateNoteInput, Note } from '@shared/ipc'
import type { Db } from '.'

const COLUMNS = 'id, title, content, created_at AS createdAt'

export interface NotesRepository {
  list: () => Note[]
  create: (input: CreateNoteInput) => Note
  remove: (id: number) => void
}

export function createNotesRepository(db: Db): NotesRepository {
  const list = db.prepare<[], Note>(`SELECT ${COLUMNS} FROM notes ORDER BY id DESC`)
  const insert = db.prepare<[string, string], Note>(
    `INSERT INTO notes (title, content) VALUES (?, ?) RETURNING ${COLUMNS}`
  )
  const remove = db.prepare<[number]>('DELETE FROM notes WHERE id = ?')

  return {
    list: () => list.all(),
    create: ({ title, content }) => {
      const trimmed = title.trim()
      if (!trimmed) throw new Error('標題不可為空')
      return insert.get(trimmed, content)!
    },
    remove: (id) => {
      remove.run(id)
    }
  }
}
