import { SqliteError } from 'better-sqlite3'
import { isHttpUrl, OUTCOMES, STAGES, WORK_MODES } from '@shared/applications'
import { EVENT_TYPES, INTERVIEW_FORMATS, INTERVIEW_RESULTS } from '@shared/events'
import { isLocalDate } from '@shared/local-date'
import { AppError } from '../app-error'
import { parseId, parseNullable, parseOneOf, parseRecord, parseString } from '../parse-input'
import { openDatabase, type Db } from '.'
import type { ApplicationsRepository } from './applications'

const FORMAT = 'interviewer-backup'
const VERSION = 1

type Value = string | number | null
type Row = Record<string, Value>
type ColumnParsers = Record<string, (value: unknown) => Value>

const TABLE_NAMES = ['applications', 'stage_changes', 'events', 'interviews'] as const
type TableName = (typeof TABLE_NAMES)[number]
export type BackupTables = Record<TableName, Row[]>

export interface Backup {
  /** ISO 8601, UTC. */
  exportedAt: string
  tables: BackupTables
}

export interface BackupCounts {
  applications: number
  events: number
}

export interface BackupRepository {
  /** Serializes all data as the content of a backup file. */
  serialize: () => string
  count: () => BackupCounts
  /** Replaces all data at once; nothing changes when it fails. */
  restore: (tables: BackupTables) => void
}

const nullable =
  (parse: (value: unknown) => Value) =>
  (value: unknown): Value =>
    parseNullable(value, parse)
const oneOf =
  (allowed: readonly string[]) =>
  (value: unknown): string =>
    parseOneOf(value, allowed)

// The columns double as the file format, so a change here needs a new version.
const COLUMNS: Record<TableName, ColumnParsers> = {
  applications: {
    id: parseId,
    company: parseString,
    title: parseString,
    stage: oneOf(STAGES),
    outcome: nullable(oneOf(OUTCOMES)),
    position: parseCount,
    url: parseUrl,
    location: parseString,
    work_mode: nullable(oneOf(WORK_MODES)),
    salary: parseString,
    source: parseString,
    description: parseString,
    notes: parseString,
    last_activity_at: parseTimestamp,
    created_at: parseTimestamp,
    updated_at: parseTimestamp
  },
  stage_changes: {
    id: parseId,
    application_id: parseId,
    from_stage: nullable(oneOf(STAGES)),
    to_stage: oneOf(STAGES),
    outcome: nullable(oneOf(OUTCOMES)),
    changed_at: parseTimestamp
  },
  events: {
    id: parseId,
    application_id: parseId,
    type: oneOf(EVENT_TYPES),
    title: parseString,
    is_all_day: parseFlag,
    starts_at: parseDateOrTimestamp,
    ends_at: nullable(parseTimestamp),
    time_zone: nullable(parseTimeZone),
    completed_at: nullable(parseTimestamp),
    cancelled_at: nullable(parseTimestamp),
    created_at: parseTimestamp,
    updated_at: parseTimestamp
  },
  interviews: {
    event_id: parseId,
    round: parseId,
    format: nullable(oneOf(INTERVIEW_FORMATS)),
    location: parseString,
    interviewers: parseString,
    preparation_notes: parseString,
    review: parseString,
    result: nullable(oneOf(INTERVIEW_RESULTS))
  }
}

const TABLE_LABELS: Record<TableName, string> = {
  applications: '應徵',
  stage_changes: '階段紀錄',
  events: '行程',
  interviews: '面試資訊'
}

export function createBackupRepository(
  db: Db,
  applications: Pick<ApplicationsRepository, 'forgetMoves'>,
  now: () => Date = () => new Date()
): BackupRepository {
  const readTables = db.transaction(
    () =>
      Object.fromEntries(
        TABLE_NAMES.map((table) => {
          const columns = Object.keys(COLUMNS[table])
          const sql = `SELECT ${columns.join(', ')} FROM ${table} ORDER BY ${columns[0]}`
          return [table, db.prepare<[], Row>(sql).all()]
        })
      ) as BackupTables
  )
  const countRows = (table: TableName): number =>
    db.prepare<[], number>(`SELECT count(*) FROM ${table}`).pluck().get()!
  const replaceAll = db.transaction((tables: BackupTables) => {
    // The other tables follow through their foreign keys.
    db.exec('DELETE FROM applications')
    insertTables(db, tables)
  })

  return {
    serialize: () => {
      const backup: Backup = { exportedAt: now().toISOString(), tables: readTables() }
      return JSON.stringify({ format: FORMAT, version: VERSION, ...backup }, null, 2)
    },
    count: () => ({ applications: countRows('applications'), events: countRows('events') }),
    restore: (tables) => {
      replaceAll(tables)
      applications.forgetMoves()
    }
  }
}

/** Accepts only content that can be restored completely. */
export function parseBackup(content: string): Backup {
  const file = parseJson(content)
  if (file?.format !== FORMAT) throw new AppError('這不是 Interviewer 的備份檔')
  if (typeof file.version === 'number' && file.version > VERSION) {
    throw new AppError('這個備份檔來自較新版本的 app，請先更新 app')
  }
  if (file.version !== VERSION) throwDamaged()

  const { exportedAt, tables } = guard(() => ({
    exportedAt: parseTimestamp(file.exportedAt),
    tables: parseRecord(file.tables)
  }))
  const backup: Backup = {
    exportedAt,
    tables: Object.fromEntries(
      TABLE_NAMES.map((table) => [table, parseRows(table, tables[table])])
    ) as BackupTables
  }
  requireConsistency(backup.tables)
  return backup
}

function parseJson(content: string): Record<string, unknown> | undefined {
  try {
    // Editors may add a byte order mark, which JSON does not allow.
    return parseRecord(JSON.parse(content.replace(/^\uFEFF/, '')))
  } catch {
    return undefined
  }
}

function parseRows(table: TableName, rows: unknown): Row[] {
  if (!Array.isArray(rows)) throwDamaged()
  return rows.map((row: unknown, index) =>
    guard(
      () => {
        const record = parseRecord(row)
        return Object.fromEntries(
          Object.entries(COLUMNS[table]).map(([column, parse]) => [column, parse(record[column])])
        )
      },
      `${TABLE_LABELS[table]}第 ${index + 1} 筆`
    )
  )
}

function requireConsistency(tables: BackupTables): void {
  const withStage = new Set(tables.stage_changes.map((row) => row.application_id))
  const interviews = new Set(tables.interviews.map((row) => row.event_id))
  const isComplete =
    tables.applications.every(({ id }) => withStage.has(id)) &&
    tables.events.every(({ id, type }) => interviews.has(id) === (type === 'interview'))
  if (!isComplete) throwDamaged()

  // A trial run lets the table constraints check everything else.
  const trial = openDatabase(':memory:')
  try {
    trial.transaction(() => insertTables(trial, tables))()
  } catch (error) {
    if (error instanceof SqliteError && error.code.startsWith('SQLITE_CONSTRAINT')) throwDamaged()
    throw error
  } finally {
    trial.close()
  }
}

function insertTables(db: Db, tables: BackupTables): void {
  for (const table of TABLE_NAMES) {
    const columns = Object.keys(COLUMNS[table])
    const insert = db.prepare<Row>(
      `INSERT INTO ${table} (${columns.join(', ')})
       VALUES (${columns.map((column) => `@${column}`).join(', ')})`
    )
    for (const row of tables[table]) insert.run(row)
  }
}

function guard<T>(parse: () => T, place?: string): T {
  try {
    return parse()
  } catch (error) {
    if (error instanceof AppError) throwDamaged(place)
    throw error
  }
}

function throwDamaged(place?: string): never {
  throw new AppError(`備份檔的內容不完整或有誤${place ? `（${place}）` : ''}`)
}

function requireValid<T>(value: T, isValid: boolean): T {
  if (!isValid) throwDamaged()
  return value
}

function parseCount(value: unknown): number {
  return requireValid(value as number, Number.isSafeInteger(value) && (value as number) >= 0)
}

function parseFlag(value: unknown): number {
  return requireValid(value as number, value === 0 || value === 1)
}

function parseUrl(value: unknown): string {
  const url = parseString(value)
  return requireValid(url, url === '' || isHttpUrl(url))
}

/** Stored timestamps share one format so that they sort as text. */
function parseTimestamp(value: unknown): string {
  const timestamp = parseString(value)
  const date = new Date(timestamp)
  return requireValid(timestamp, !Number.isNaN(date.getTime()) && date.toISOString() === timestamp)
}

function parseDateOrTimestamp(value: unknown): string {
  const text = parseString(value)
  return isLocalDate(text) ? text : parseTimestamp(text)
}

function parseTimeZone(value: unknown): string {
  const timeZone = parseString(value)
  try {
    new Intl.DateTimeFormat('en', { timeZone })
  } catch {
    throwDamaged()
  }
  return timeZone
}
