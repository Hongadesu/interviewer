import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { writeTextFile } from './files'

const KEPT_COUNT = 3
const FILE_NAME = /^before-restore-\d{8}T\d{9}Z\.json$/

/** Backups of the data that a restore is about to replace. */
export interface RestorePoints {
  folder: string
  exists: () => boolean
  save: (content: string, savedAt: Date) => void
}

export function createRestorePoints(folder: string): RestorePoints {
  // The names sort chronologically.
  const list = (): string[] =>
    existsSync(folder)
      ? readdirSync(folder)
          .filter((name) => FILE_NAME.test(name))
          .sort()
      : []

  return {
    folder,
    exists: () => list().length > 0,
    save: (content, savedAt) => {
      mkdirSync(folder, { recursive: true })
      const stamp = savedAt.toISOString().replace(/[-:.]/g, '')
      writeTextFile(join(folder, `before-restore-${stamp}.json`), content)
      removeOldest(folder, list())
    }
  }
}

function removeOldest(folder: string, names: string[]): void {
  for (const name of names.slice(0, -KEPT_COUNT)) {
    try {
      rmSync(join(folder, name))
    } catch (error) {
      // A leftover file must not stop the restore.
      console.error(error)
    }
  }
}
