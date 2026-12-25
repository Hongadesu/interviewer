import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi, type Mocked } from 'vitest'
import type { EventSchedule, EventType } from '@shared/events'
import { openDatabase, type Db } from './db'
import { createApplicationsRepository, type ApplicationsRepository } from './db/applications'
import { createBackupRepository, type BackupRepository } from './db/backup'
import { createEventsRepository, type EventsRepository } from './db/events'
import { createFileTransfer, type FileDialogs, type FileTransfer } from './file-transfer'
import { createRestorePoints, type RestorePoints } from './restore-points'

const FUTURE: EventSchedule = {
  isAllDay: false,
  startsAt: '2026-12-28T06:00:00.000Z',
  endsAt: '2026-12-28T07:00:00.000Z',
  timeZone: 'Asia/Taipei'
}
const PAST: EventSchedule = {
  ...FUTURE,
  startsAt: '2026-12-20T06:00:00.000Z',
  endsAt: '2026-12-20T07:00:00.000Z'
}

describe('file transfer', () => {
  let folder: string
  let backupsFolder: string
  let db: Db
  let currentTime: Date
  let applications: ApplicationsRepository
  let events: EventsRepository
  let backup: BackupRepository
  let restorePoints: RestorePoints
  let dialogs: Mocked<FileDialogs>
  let files: FileTransfer

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    folder = mkdtempSync(join(tmpdir(), 'interviewer-files-'))
    backupsFolder = join(folder, 'backups')
    db = openDatabase(':memory:')
    currentTime = new Date('2026-12-25T01:00:00.000Z')
    const now = (): Date => currentTime
    applications = createApplicationsRepository(db, now)
    events = createEventsRepository(db, applications, now)
    backup = createBackupRepository(db, applications, now)
    restorePoints = createRestorePoints(backupsFolder)
    dialogs = {
      chooseSavePath: vi.fn(async (name) => join(folder, name)),
      chooseFile: vi.fn(async () => join(folder, 'backup.json')),
      openFolder: vi.fn(async () => undefined)
    }
    files = createFileTransfer({ events, backup, restorePoints, dialogs, now })
    applications.create({
      company: 'Acme',
      title: 'Engineer',
      stage: 'applied',
      url: 'https://example.com/job'
    })
  })
  afterEach(() => {
    db.close()
    rmSync(folder, { recursive: true })
    vi.restoreAllMocks()
  })

  function add(schedule: EventSchedule, type: EventType = 'interview'): number {
    return events.create({ applicationId: 1, type, schedule }).id
  }

  function read(name: string): string {
    return readFileSync(join(folder, name), 'utf8')
  }

  function companies(): string[] {
    return applications.list().map(({ company }) => company)
  }

  describe('exporting events', () => {
    it('given events in every state, when they are exported, then only the upcoming ones are written', async () => {
      const upcoming = add(FUTURE)
      const cancelled = add(FUTURE)
      events.cancel(cancelled)
      const pending = add(PAST)
      const completed = add(PAST, 'assessment')
      events.complete(completed)
      const overdue = add({ ...PAST, endsAt: null }, 'deadline')
      add(FUTURE)

      const count = await files.exportEvents([upcoming, cancelled, pending, completed, overdue, 99])

      expect(count).toBe(1)
      const ics = read('interviewer-2026-12-25.ics')
      expect(ics.match(/UID:event-(\d+)/g)).toEqual([`UID:event-${upcoming}`])
      expect(ics.replaceAll('\r\n ', '')).toContain('職缺連結：https://example.com/job')
    })

    it('should not ask where to save when there is nothing to export', async () => {
      await expect(files.exportEvents([add(PAST)])).rejects.toThrow('沒有可匯出的行程')
      await expect(files.exportEvents([])).rejects.toThrow('沒有可匯出的行程')
      expect(dialogs.chooseSavePath).not.toHaveBeenCalled()
    })

    it('should not write a file when the user cancels', async () => {
      dialogs.chooseSavePath.mockResolvedValue(null)
      expect(await files.exportEvents([add(FUTURE)])).toBeNull()
      expect(readdirSync(folder)).toEqual([])
    })
  })

  describe('exporting a backup', () => {
    it('given an existing file, when a backup is saved under the same name, then the file is replaced', async () => {
      const name = 'interviewer-backup-2026-12-25.json'
      writeFileSync(join(folder, name), 'old')

      expect(await files.exportBackup()).toBe(true)

      expect(read(name)).toBe(backup.serialize())
      expect(readdirSync(folder)).toEqual([name])
    })

    it('should not write a file when the user cancels', async () => {
      dialogs.chooseSavePath.mockResolvedValue(null)
      expect(await files.exportBackup()).toBe(false)
      expect(readdirSync(folder)).toEqual([])
    })

    it('should explain the problem and leave nothing behind when the file cannot be written', async () => {
      dialogs.chooseSavePath.mockResolvedValue(join(folder, 'missing', 'backup.json'))
      await expect(files.exportBackup()).rejects.toThrow('無法寫入檔案：找不到這個位置')

      mkdirSync(join(folder, 'taken'))
      dialogs.chooseSavePath.mockResolvedValue(join(folder, 'taken'))
      await expect(files.exportBackup()).rejects.toThrow('無法寫入檔案')
      expect(readdirSync(folder)).toEqual(['taken'])
    })
  })

  describe('restoring a backup', () => {
    function saveBackup(): void {
      writeFileSync(join(folder, 'backup.json'), backup.serialize())
    }

    it('given a chosen backup, when it is restored, then the replaced data can be restored again', async () => {
      saveBackup()
      applications.create({ company: 'Globex', title: 'Designer', stage: 'saved' })
      add(FUTURE)
      expect(files.hasRestorePoint()).toBe(false)

      expect(await files.chooseBackup()).toEqual({
        exportedAt: '2026-12-25T01:00:00.000Z',
        backup: { applications: 1, events: 0 },
        current: { applications: 2, events: 1 }
      })
      files.restoreBackup()
      expect(companies()).toEqual(['Acme'])

      expect(files.hasRestorePoint()).toBe(true)
      const [name] = readdirSync(backupsFolder)
      dialogs.chooseFile.mockResolvedValue(join(backupsFolder, name))
      await files.chooseBackup()
      files.restoreBackup()
      expect(companies().sort()).toEqual(['Acme', 'Globex'])
      expect(events.list()).toHaveLength(1)
    })

    it('should use the checked content when the file changes before confirming', async () => {
      saveBackup()
      await files.chooseBackup()
      writeFileSync(join(folder, 'backup.json'), 'changed')

      files.restoreBackup()
      expect(companies()).toEqual(['Acme'])
    })

    it('should reject the restore when no usable backup was chosen last', async () => {
      expect(() => files.restoreBackup()).toThrow('請先選擇備份檔')

      saveBackup()
      await files.chooseBackup()
      writeFileSync(join(folder, 'backup.json'), 'broken')
      await expect(files.chooseBackup()).rejects.toThrow('這不是 Interviewer 的備份檔')
      expect(() => files.restoreBackup()).toThrow('請先選擇備份檔')
    })

    it('should reject a second restore when the backup was already restored', async () => {
      saveBackup()
      await files.chooseBackup()
      files.restoreBackup()
      expect(() => files.restoreBackup()).toThrow('請先選擇備份檔')
    })

    it('should resolve to null when the user cancels', async () => {
      dialogs.chooseFile.mockResolvedValue(null)
      expect(await files.chooseBackup()).toBeNull()
    })

    it('should explain the problem when the file cannot be read', async () => {
      await expect(files.chooseBackup()).rejects.toThrow('無法讀取檔案：找不到這個位置')
    })

    it('given a failing safety backup, when a restore is confirmed, then the data stays and a retry is possible', async () => {
      saveBackup()
      await files.chooseBackup()
      applications.create({ company: 'Globex', title: 'Designer', stage: 'saved' })
      // A file in place of the folder makes saving fail.
      writeFileSync(backupsFolder, '')

      expect(() => files.restoreBackup()).toThrow('無法備份目前的資料，因此沒有還原')
      expect(companies()).toHaveLength(2)

      rmSync(backupsFolder)
      files.restoreBackup()
      expect(companies()).toEqual(['Acme'])
    })

    it('should not save a safety backup when there is no data to replace', async () => {
      saveBackup()
      applications.remove(1)
      await files.chooseBackup()
      files.restoreBackup()

      expect(companies()).toEqual(['Acme'])
      expect(existsSync(backupsFolder)).toBe(false)
    })
  })

  describe('restore points', () => {
    it('given more than three restore points, when another is saved, then only the oldest own files are removed', () => {
      mkdirSync(backupsFolder)
      const others = ['before-restore-mine.json', 'notes.txt']
      others.forEach((name) => writeFileSync(join(backupsFolder, name), ''))

      for (let day = 1; day <= 5; day++) {
        restorePoints.save(`${day}`, new Date(Date.UTC(2026, 11, day)))
      }

      expect(readdirSync(backupsFolder).sort()).toEqual([
        'before-restore-20261203T000000000Z.json',
        'before-restore-20261204T000000000Z.json',
        'before-restore-20261205T000000000Z.json',
        ...others
      ])
    })

    it('should open their folder when requested', async () => {
      await files.openRestorePoints()
      expect(dialogs.openFolder).toHaveBeenCalledWith(backupsFolder)
    })
  })
})
