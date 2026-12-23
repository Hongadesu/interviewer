import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openDatabase, type Db } from '.'
import { migrate } from './migrations'
import { createNotesRepository, type NotesRepository } from './notes'

describe('notes repository', () => {
  let db: Db
  let notes: NotesRepository

  beforeEach(() => {
    db = openDatabase(':memory:')
    notes = createNotesRepository(db)
  })
  afterEach(() => db.close())

  it('新增後可依新到舊列出', () => {
    notes.create({ title: ' 第一則 ', content: 'a' })
    notes.create({ title: '第二則', content: 'b' })

    expect(notes.list()).toMatchObject([
      { id: 2, title: '第二則', content: 'b' },
      { id: 1, title: '第一則', content: 'a' }
    ])
  })

  it('拒絕空白標題', () => {
    expect(() => notes.create({ title: '  ', content: '' })).toThrow('標題不可為空')
    expect(notes.list()).toEqual([])
  })

  it('可刪除', () => {
    const { id } = notes.create({ title: 'x', content: '' })
    notes.remove(id)
    expect(notes.list()).toEqual([])
  })

  it('重複執行 migration 不會影響既有資料', () => {
    notes.create({ title: 'x', content: '' })
    migrate(db)
    expect(notes.list()).toHaveLength(1)
  })
})
