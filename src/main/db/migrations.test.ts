import Database from 'better-sqlite3'
import { expect, it } from 'vitest'
import { createApplicationsRepository } from './applications'
import { createEventsRepository } from './events'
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

it('given a database created before events existed, when it is migrated, then existing applications are unchanged and events can be stored', () => {
  const db = new Database(':memory:')
  db.pragma('foreign_keys = ON')
  migrate(db)
  db.exec('DROP TABLE interviews; DROP TABLE events; PRAGMA user_version = 3;')
  const insert = `
    INSERT INTO applications
      (company, title, stage, position, notes, last_activity_at, created_at, updated_at)
    VALUES ('Acme', 'Engineer', 'applied', 0, 'Referral', '2026-12-01T00:00:00.000Z',
      '2026-12-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z');
    INSERT INTO stage_changes (application_id, to_stage, changed_at)
    VALUES (1, 'applied', '2026-12-01T00:00:00.000Z');`
  db.exec(insert)
  const readAll = (): unknown[] => [
    db.prepare('SELECT * FROM applications').all(),
    db.prepare('SELECT * FROM stage_changes').all()
  ]
  const before = readAll()

  migrate(db)

  expect(readAll()).toEqual(before)
  const applications = createApplicationsRepository(db)
  createEventsRepository(db, applications).create({
    applicationId: 1,
    type: 'deadline',
    schedule: { isAllDay: true, startsAt: '2026-12-31', endsAt: null, timeZone: null }
  })
  expect(applications.get(1)).toMatchObject({ notes: 'Referral', events: [{ type: 'deadline' }] })
  db.close()
})
