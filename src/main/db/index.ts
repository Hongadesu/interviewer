import Database, { SqliteError } from 'better-sqlite3'
import { migrate } from './migrations'

export type Db = Database.Database

export class DamagedDatabaseError extends Error {
  override name = 'DamagedDatabaseError'
}

export function openDatabase(filename: string): Db {
  const db = new Database(filename)
  try {
    db.pragma('journal_mode = WAL')
    db.pragma('foreign_keys = ON')
    const problem = db.pragma('quick_check(1)', { simple: true })
    if (problem !== 'ok') throw new DamagedDatabaseError(String(problem))
    migrate(db)
    return db
  } catch (error) {
    // An open handle would keep the file locked.
    db.close()
    if (isDamage(error)) throw new DamagedDatabaseError(error.message, { cause: error })
    throw error
  }
}

function isDamage(error: unknown): error is Error {
  return error instanceof SqliteError && /^SQLITE_(CORRUPT|NOTADB)/.test(error.code)
}
