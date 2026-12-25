import { existsSync, renameSync } from 'node:fs'
import { join, parse } from 'node:path'
import { DamagedDatabaseError, openDatabase, type Db } from './db'

/** Files that SQLite keeps next to the database. */
const SUFFIXES = ['', '-wal', '-shm']

/**
 * Opens the database, offering to start over when it is damaged.
 * Returns `null` when the user declines; other failures are thrown.
 */
export function openAppDatabase(
  path: string,
  confirmStartOver: () => boolean,
  now: () => Date = () => new Date()
): Db | null {
  try {
    return openDatabase(path)
  } catch (error) {
    if (!(error instanceof DamagedDatabaseError)) throw error
    console.error(error)
    if (!confirmStartOver()) return null
    setAside(path, now())
    return openDatabase(path)
  }
}

function setAside(path: string, damagedAt: Date): void {
  const { dir, name, ext } = parse(path)
  const stamp = damagedAt.toISOString().replace(/[-:.]/g, '')
  const keptPath = join(dir, `${name}.damaged-${stamp}${ext}`)
  for (const suffix of SUFFIXES) {
    if (existsSync(path + suffix)) renameSync(path + suffix, keptPath + suffix)
  }
}
