import type { Database } from 'better-sqlite3'

// Append-only: `user_version` stores how many entries have been applied.
const migrations: string[] = [
  `CREATE TABLE notes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL,
    content    TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  ) STRICT`,
  `CREATE TABLE applications (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    company          TEXT NOT NULL CHECK (trim(company) <> ''),
    title            TEXT NOT NULL CHECK (trim(title) <> ''),
    stage            TEXT NOT NULL
      CHECK (stage IN ('saved', 'applied', 'interviewing', 'offer', 'closed')),
    outcome          TEXT
      CHECK (outcome IN ('accepted', 'declined', 'rejected', 'withdrawn', 'ghosted')),
    position         INTEGER NOT NULL,
    url              TEXT NOT NULL DEFAULT '',
    location         TEXT NOT NULL DEFAULT '',
    work_mode        TEXT CHECK (work_mode IN ('onsite', 'hybrid', 'remote')),
    salary           TEXT NOT NULL DEFAULT '',
    source           TEXT NOT NULL DEFAULT '',
    description      TEXT NOT NULL DEFAULT '',
    notes            TEXT NOT NULL DEFAULT '',
    last_activity_at TEXT NOT NULL,
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL,
    CHECK ((stage = 'closed') = (outcome IS NOT NULL))
  ) STRICT;

  CREATE INDEX applications_stage_position ON applications (stage, position);

  CREATE TABLE stage_changes (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER NOT NULL REFERENCES applications (id) ON DELETE CASCADE,
    from_stage     TEXT
      CHECK (from_stage IN ('saved', 'applied', 'interviewing', 'offer', 'closed')),
    to_stage       TEXT NOT NULL
      CHECK (to_stage IN ('saved', 'applied', 'interviewing', 'offer', 'closed')),
    outcome        TEXT
      CHECK (outcome IN ('accepted', 'declined', 'rejected', 'withdrawn', 'ghosted')),
    changed_at     TEXT NOT NULL,
    CHECK ((to_stage = 'closed') = (outcome IS NOT NULL))
  ) STRICT;

  CREATE INDEX stage_changes_application ON stage_changes (application_id, id);`,
  'DROP TABLE notes'
]

export function migrate(db: Database): void {
  const current = db.pragma('user_version', { simple: true }) as number

  db.transaction(() => {
    for (const sql of migrations.slice(current)) db.exec(sql)
    if (current < migrations.length) db.pragma(`user_version = ${migrations.length}`)
  })()
}
