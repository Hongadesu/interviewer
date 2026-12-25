import type { RestorePreview } from '@shared/backup'
import { getEventStatus } from '@shared/events'
import { buildIcs } from '@shared/ics'
import { toLocalDate } from '@shared/local-date'
import { AppError } from './app-error'
import { parseBackup, type Backup, type BackupRepository } from './db/backup'
import type { EventsRepository } from './db/events'
import { readTextFile, writeTextFile } from './files'
import type { RestorePoints } from './restore-points'

export interface FileType {
  name: string
  extension: string
}

export interface FileDialogs {
  /** Resolves to `null` when the user cancels. */
  chooseSavePath: (defaultName: string, type: FileType) => Promise<string | null>
  /** Resolves to `null` when the user cancels. */
  chooseFile: (type: FileType) => Promise<string | null>
  openFolder: (path: string) => Promise<void>
}

export interface FileTransfer {
  /** Resolves to the number of exported events, or `null` when the user cancels. */
  exportEvents: (ids: number[]) => Promise<number | null>
  /** Resolves to whether a file was saved. */
  exportBackup: () => Promise<boolean>
  /** Resolves to `null` when the user cancels. */
  chooseBackup: () => Promise<RestorePreview | null>
  /** Restores the backup that was chosen last. */
  restoreBackup: () => void
  hasRestorePoint: () => boolean
  openRestorePoints: () => Promise<void>
}

export interface FileTransferOptions {
  events: Pick<EventsRepository, 'listForExport'>
  backup: BackupRepository
  restorePoints: RestorePoints
  dialogs: FileDialogs
  now?: () => Date
}

const CALENDAR: FileType = { name: '行事曆', extension: 'ics' }
const BACKUP: FileType = { name: '備份檔', extension: 'json' }

export function createFileTransfer({
  events,
  backup,
  restorePoints,
  dialogs,
  now = () => new Date()
}: FileTransferOptions): FileTransfer {
  // Keeps the checked content, because the file may change before the user confirms.
  let chosen: Backup | null = null

  return {
    exportEvents: async (ids) => {
      const upcoming = events
        .listForExport(ids)
        .filter((event) => getEventStatus(event, now()) === 'upcoming')
      if (upcoming.length === 0) throw new AppError('沒有可匯出的行程')

      const path = await dialogs.chooseSavePath(`interviewer-${toLocalDate(now())}.ics`, CALENDAR)
      if (path === null) return null
      writeTextFile(path, buildIcs(upcoming, now()))
      return upcoming.length
    },
    exportBackup: async () => {
      const path = await dialogs.chooseSavePath(
        `interviewer-backup-${toLocalDate(now())}.json`,
        BACKUP
      )
      if (path === null) return false
      writeTextFile(path, backup.serialize())
      return true
    },
    chooseBackup: async () => {
      const path = await dialogs.chooseFile(BACKUP)
      if (path === null) return null
      chosen = null
      chosen = parseBackup(readTextFile(path))
      const { exportedAt, tables } = chosen
      return {
        exportedAt,
        backup: { applications: tables.applications.length, events: tables.events.length },
        current: backup.count()
      }
    },
    restoreBackup: () => {
      if (!chosen) throw new AppError('請先選擇備份檔')
      if (backup.count().applications > 0) saveRestorePoint()
      backup.restore(chosen.tables)
      chosen = null
    },
    hasRestorePoint: restorePoints.exists,
    openRestorePoints: () => dialogs.openFolder(restorePoints.folder)
  }

  function saveRestorePoint(): void {
    try {
      restorePoints.save(backup.serialize(), now())
    } catch (error) {
      console.error(error)
      const reason = error instanceof AppError ? `（${error.message}）` : ''
      throw new AppError(`無法備份目前的資料，因此沒有還原${reason}`)
    }
  }
}
