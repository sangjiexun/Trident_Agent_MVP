import Database from 'better-sqlite3'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { migrate } from './migrate'

let singleton: Database.Database | undefined

export function getDbPath(): string {
  const configured = process.env.TRIDENT_DB_PATH?.trim()
  if (configured) return resolve(configured)
  const legacy = join(process.cwd(), 'backend', 'trident_event_bus.db')
  if (existsSync(legacy)) return legacy
  return join(process.cwd(), 'data', 'trident_event_bus.db')
}

export function getDatabase(): Database.Database {
  if (singleton) return singleton
  const path = getDbPath()
  mkdirSync(dirname(path), { recursive: true })
  singleton = new Database(path)
  singleton.pragma('journal_mode = WAL')
  singleton.pragma('busy_timeout = 30000')
  singleton.pragma('foreign_keys = ON')
  migrate(singleton)
  return singleton
}

export function closeDatabase(): void {
  singleton?.close()
  singleton = undefined
}
