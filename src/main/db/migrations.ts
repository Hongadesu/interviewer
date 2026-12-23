import type { Database } from 'better-sqlite3'

// Append-only: `user_version` stores how many entries have been applied.
const migrations: string[] = [
  `CREATE TABLE notes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  ) STRICT`
]

export function migrate(db: Database): void {
  const current = db.pragma('user_version', { simple: true }) as number

  db.transaction(() => {
    for (const sql of migrations.slice(current)) db.exec(sql)
    if (current < migrations.length) db.pragma(`user_version = ${migrations.length}`)
  })()
}
