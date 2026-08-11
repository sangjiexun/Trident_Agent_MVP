import { existsSync } from 'node:fs'
import { defineEventHandler } from 'h3'
import { getDatabase, getDbPath } from '../db'
import { eventBus } from '../utils/eventBus'
import { engineStatus } from '../engine'

export default defineEventHandler(() => {
  getDatabase()
  return {
    status: 'ok',
    db_path: getDbPath(),
    db_exists: existsSync(getDbPath()),
    sse_clients: eventBus.clientCount,
    engine: engineStatus(),
  }
})
