import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { EventSchedule } from '@shared/events'
import { openDatabase, type Db } from '.'
import { createApplicationsRepository, type ApplicationsRepository } from './applications'
import { createBackupRepository, parseBackup, type BackupRepository } from './backup'
import { createEventsRepository, type EventsRepository } from './events'

const NOW = new Date('2026-12-25T01:00:00.000Z')
const INTERVIEW_TIME: EventSchedule = {
  isAllDay: false,
  startsAt: '2026-12-24T06:00:00.000Z',
  endsAt: '2026-12-24T07:00:00.000Z',
  timeZone: 'Asia/Taipei'
}
const ALL_DAY: EventSchedule = {
  isAllDay: true,
  startsAt: '2026-12-31',
  endsAt: null,
  timeZone: null
}

interface Workspace {
  db: Db
  applications: ApplicationsRepository
  events: EventsRepository
  backup: BackupRepository
}

type EditableRow = Record<string, unknown>
interface EditableFile {
  format: unknown
  version: unknown
  exportedAt: unknown
  tables: Record<'applications' | 'stage_changes' | 'events' | 'interviews', EditableRow[]>
}

describe('backup', () => {
  const opened: Db[] = []
  let source: Workspace

  function openWorkspace(): Workspace {
    const db = openDatabase(':memory:')
    opened.push(db)
    const now = (): Date => NOW
    const applications = createApplicationsRepository(db, now)
    const events = createEventsRepository(db, applications, now)
    return { db, applications, events, backup: createBackupRepository(db, applications, now) }
  }

  function fill({ applications, events }: Workspace): void {
    const acme = applications.create({
      company: 'Acme, "Inc" 🚀',
      title: '工程師',
      url: 'https://example.com/job',
      stage: 'saved'
    })
    applications.update(acme.id, { workMode: 'remote', notes: 'Line 1\nLine 2' })
    applications.move({ id: acme.id, stage: 'interviewing' })
    const interview = events.create({
      applicationId: acme.id,
      type: 'interview',
      schedule: INTERVIEW_TIME,
      interview: { format: 'video', location: 'https://meet.example.com', interviewers: 'Lee' }
    })
    events.recordResult(interview.id, { result: 'passed', review: 'Good' })
    events.create({ applicationId: acme.id, type: 'deadline', title: 'Offer', schedule: ALL_DAY })

    const removed = applications.create({ company: 'Removed', title: 'Engineer', stage: 'saved' })
    applications.remove(removed.id)
    const globex = applications.create({ company: 'Globex', title: 'Designer', stage: 'applied' })
    applications.move({ id: globex.id, stage: 'closed', outcome: 'ghosted' })
    const initech = applications.create({ company: 'Initech', title: 'QA', stage: 'interviewing' })
    const followUp = events.create({
      applicationId: initech.id,
      type: 'follow_up',
      schedule: { ...INTERVIEW_TIME, endsAt: null }
    })
    events.cancel(followUp.id)
  }

  function readAll({ applications, events }: Workspace): unknown {
    const list = applications.list()
    return { list, details: list.map(({ id }) => applications.get(id)), events: events.list() }
  }

  function restore(target: Workspace, content: string): void {
    target.backup.restore(parseBackup(content).tables)
  }

  function edit(change: (file: EditableFile) => void): string {
    const file = JSON.parse(source.backup.serialize()) as EditableFile
    change(file)
    return JSON.stringify(file)
  }

  beforeEach(() => {
    source = openWorkspace()
    fill(source)
  })
  afterEach(() => opened.splice(0).forEach((db) => db.close()))

  describe('restoring', () => {
    it('given an empty database, when a backup is restored, then all data and the next backup are identical', () => {
      const target = openWorkspace()
      const content = source.backup.serialize()

      restore(target, content)

      expect(readAll(target)).toEqual(readAll(source))
      expect(target.backup.serialize()).toBe(content)
      expect(target.backup.count()).toEqual({ applications: 3, events: 3 })
    })

    it('given existing data, when a backup is restored, then the existing data is replaced', () => {
      const target = openWorkspace()
      for (let index = 0; index < 5; index++) {
        target.applications.create({ company: `Old ${index}`, title: 'Old', stage: 'offer' })
      }

      restore(target, source.backup.serialize())

      expect(readAll(target)).toEqual(readAll(source))
    })

    it('given a restored backup, when an application and an event are created, then they get unused ids', () => {
      const target = openWorkspace()
      restore(target, source.backup.serialize())
      const usedIds = target.events.list().map(({ id }) => id)

      const created = target.applications.create({ company: 'New', title: 'New', stage: 'saved' })
      const event = target.events.create({
        applicationId: created.id,
        type: 'interview',
        schedule: INTERVIEW_TIME
      })

      expect(target.applications.list()).toHaveLength(4)
      expect(usedIds).not.toContain(event.id)
      expect(event.round).toBe(1)
    })

    it('given an empty backup, when it is restored, then no data remains', () => {
      restore(source, openWorkspace().backup.serialize())

      expect(source.backup.count()).toEqual({ applications: 0, events: 0 })
    })

    it('should not undo an earlier move when the data has been replaced', () => {
      const { id } = source.applications.list()[0]
      const { stageChangeId } = source.applications.move({ id, stage: 'offer' })
      const content = source.backup.serialize()

      restore(source, content)

      expect(() => source.applications.undoMove(id, stageChangeId!)).toThrow('已無法復原')
      expect(source.backup.serialize()).toBe(content)
    })

    it('given a failure halfway, when a backup is restored, then the existing data is unchanged', () => {
      const before = source.backup.serialize()
      const { tables } = parseBackup(before)
      const broken = { ...tables, interviews: [{ ...tables.interviews[0], event_id: 999 }] }

      expect(() => source.backup.restore(broken)).toThrow('FOREIGN KEY')
      expect(source.backup.serialize()).toBe(before)
    })
  })

  describe('checking a file', () => {
    it('should report when the backup was made', () => {
      expect(parseBackup(source.backup.serialize()).exportedAt).toBe(NOW.toISOString())
    })

    it('should accept the file when an editor added a byte order mark', () => {
      expect(parseBackup(`\uFEFF${source.backup.serialize()}`).tables.applications).toHaveLength(3)
    })

    it.each(['', 'not json', '[]', 'null', '{}', '{"format":"other","version":1}'])(
      'should reject the file when its content is %j',
      (content) => {
        expect(() => parseBackup(content)).toThrow('這不是 Interviewer 的備份檔')
      }
    )

    it('should ask to update the app when the file comes from a newer version', () => {
      const content = edit((file) => (file.version = 2))
      expect(() => parseBackup(content)).toThrow('請先更新 app')
    })

    it('should name the broken entry when a value is invalid', () => {
      const content = edit(({ tables }) => (tables.events[1].type = 'meeting'))
      expect(() => parseBackup(content)).toThrow('備份檔的內容不完整或有誤（行程第 2 筆）')
    })

    it.each<[string, (file: EditableFile) => unknown]>([
      ['the version is not a number', (file) => (file.version = '1')],
      ['the backup time is missing', (file) => delete file.exportedAt],
      ['a table is missing', ({ tables }) => delete (tables as Partial<typeof tables>).events],
      ['an entry is not an object', ({ tables }) => (tables.events[0] = null as never)],
      ['a field is missing', ({ tables }) => delete tables.applications[0].notes],
      ['a company is blank', ({ tables }) => (tables.applications[0].company = ' ')],
      ['a stage is unknown', ({ tables }) => (tables.applications[0].stage = 'hired')],
      ['a position is negative', ({ tables }) => (tables.applications[0].position = -1)],
      ['a link is unsafe', ({ tables }) => (tables.applications[0].url = 'file:///C:/a.exe')],
      ['a timestamp has no zone', ({ tables }) => (tables.events[0].created_at = '2026-12-24')],
      ['a time zone is unknown', ({ tables }) => (tables.events[0].time_zone = 'Mars/Base')],
      ['a flag is not 0 or 1', ({ tables }) => (tables.events[0].is_all_day = true)],
      [
        'an event ends before it starts',
        ({ tables }) => (tables.events[0].ends_at = '2026-12-24T05:00:00.000Z')
      ],
      [
        'an open application has an outcome',
        ({ tables }) => (tables.applications[0].outcome = 'rejected')
      ],
      ['an id is repeated', ({ tables }) => tables.applications.push(tables.applications[0])],
      ['an application is missing', ({ tables }) => tables.applications.shift()],
      ['an application has no stage changes', ({ tables }) => (tables.stage_changes = [])],
      ['an interview has no details', ({ tables }) => (tables.interviews = [])],
      [
        'a deadline has interview details',
        ({ tables }) =>
          tables.interviews.push({ ...tables.interviews[0], event_id: tables.events[1].id })
      ]
    ])('should reject the file when %s', (_, change) => {
      expect(() => parseBackup(edit(change))).toThrow('備份檔的內容不完整或有誤')
    })
  })
})
