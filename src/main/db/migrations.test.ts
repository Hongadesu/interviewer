import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { createApplicationsRepository } from './applications'
import { migrate } from './migrations'

it('given a database with only notes, when it is migrated, then existing notes are kept and applications can be stored', () => {
  const db = new Database(':memory:')
  db.exec(`
    CREATE TABLE notes (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      title      TEXT NOT NULL,
      content    TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    ) STRICT;
    INSERT INTO notes (title) VALUES ('Existing note');
    PRAGMA user_version = 1;
  `)

  migrate(db)

  expect(db.prepare('SELECT title FROM notes').pluck().all()).toEqual(['Existing note'])
  const applications = createApplicationsRepository(db)
  applications.create({ company: 'Acme', title: 'Engineer', stage: 'saved' })
  expect(applications.list()).toHaveLength(1)
  db.close()
})
