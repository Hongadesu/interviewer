import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Db } from './db'
import { createApplicationsRepository } from './db/applications'
import { openAppDatabase } from './open-app-database'

const NOW = new Date('2026-12-25T01:02:03.004Z')
const KEPT_NAME = 'app.damaged-20261225T010203004Z.db'

describe('opening the app database', () => {
  let folder: string
  let path: string
  let db: Db | null

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    folder = mkdtempSync(join(tmpdir(), 'interviewer-db-'))
    path = join(folder, 'app.db')
    db = null
  })
  afterEach(() => {
    db?.close()
    rmSync(folder, { recursive: true })
    vi.restoreAllMocks()
  })

  function open(confirm: () => boolean): Db | null {
    db = openAppDatabase(path, confirm, () => NOW)
    return db
  }

  function createWithData(count: number): void {
    const created = openAppDatabase(path, () => false)!
    const applications = createApplicationsRepository(created)
    for (let index = 0; index < count; index++) {
      applications.create({ company: `Company ${index}`, title: 'Engineer', stage: 'saved' })
    }
    created.close()
  }

  it('given a healthy database, when it is opened, then its data is kept without asking', () => {
    createWithData(1)
    const confirm = vi.fn(() => true)

    expect(createApplicationsRepository(open(confirm)!).list()).toHaveLength(1)
    expect(confirm).not.toHaveBeenCalled()
  })

  it('given a file that is not a database, when the user starts over, then the file is kept and its log does not affect the new database', () => {
    writeFileSync(path, 'not a database'.repeat(100))
    writeFileSync(`${path}-wal`, 'log')
    const damaged = readFileSync(path)

    expect(createApplicationsRepository(open(() => true)!).list()).toEqual([])

    expect(readFileSync(join(folder, KEPT_NAME))).toEqual(damaged)
  })

  it('given damaged pages behind an intact header, when the database is opened, then the damage is found', () => {
    createWithData(200)
    const content = readFileSync(path)
    content.fill(0xff, 4096 * 2, 4096 * 6)
    writeFileSync(path, content)
    const confirm = vi.fn(() => true)

    expect(createApplicationsRepository(open(confirm)!).list()).toEqual([])
    expect(confirm).toHaveBeenCalledOnce()
  })

  it('should leave the damaged file untouched when the user declines', () => {
    writeFileSync(path, 'not a database'.repeat(100))
    const damaged = readFileSync(path)

    expect(open(() => false)).toBeNull()
    expect(readFileSync(path)).toEqual(damaged)
  })

  it('should not offer to start over when the problem is not damage', () => {
    path = join(folder, 'missing', 'app.db')
    const confirm = vi.fn(() => true)

    expect(() => open(confirm)).toThrow()
    expect(confirm).not.toHaveBeenCalled()
  })
})
