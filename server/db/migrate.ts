import type Database from 'better-sqlite3'
import {
  AI_DECISIONS_COLUMNS,
  CREATE_AI_DECISIONS,
  CREATE_RAW_NEWS,
  INDEXES,
  RAW_NEWS_COLUMNS,
} from './schema'

type SqliteDatabase = InstanceType<typeof Database>

function ensureColumns(
  db: SqliteDatabase,
  table: string,
  columns: readonly (readonly [string, string])[],
) {
  const existing = new Set(
    db
      .prepare(`PRAGMA table_info(${table})`)
      .all()
      .map((row) => (row as { name: string }).name),
  )
  for (const [name, definition] of columns) {
    if (!existing.has(name)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition};`)
    }
  }
}

export function migrate(db: SqliteDatabase): void {
  db.exec(CREATE_RAW_NEWS)
  db.exec(CREATE_AI_DECISIONS)
  ensureColumns(db, 'raw_news', RAW_NEWS_COLUMNS)
  ensureColumns(db, 'ai_decisions', AI_DECISIONS_COLUMNS)
  for (const index of INDEXES) db.exec(index)
}
