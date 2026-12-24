import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { createApplicationsRepository } from './applications'
import { migrate } from './migrations'

it('given a database from the first release, when it is migrated, then the notes table is dropped and applications can be stored', () => {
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

  expect(db.prepare("SELECT name FROM sqlite_master WHERE name = 'notes'").get()).toBeUndefined()
  const applications = createApplicationsRepository(db)
  applications.create({ company: 'Acme', title: 'Engineer', stage: 'saved' })
  expect(applications.list()).toHaveLength(1)
  db.close()
})

it('should keep existing applications when migrations run again', () => {
  const db = new Database(':memory:')
  migrate(db)
  const applications = createApplicationsRepository(db)
  applications.create({ company: 'Acme', title: 'Engineer', stage: 'saved' })

  migrate(db)

  expect(applications.list()).toHaveLength(1)
  db.close()
})
