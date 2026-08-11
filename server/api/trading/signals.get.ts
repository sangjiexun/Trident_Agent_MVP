import { defineEventHandler, getQuery } from 'h3'
import { getDatabase } from '../../db'
import { getTradingSignals } from '../../utils/dbQueries'

function stringQuery(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function integerQuery(value: unknown, fallback: number): number {
  const parsed = Number(value)
  return Number.isInteger(parsed) ? parsed : fallback
}

export default defineEventHandler((event) => {
  const query = getQuery(event)
  const limit = Math.min(Math.max(integerQuery(query.limit, 20), 1), 200)
  const settled = integerQuery(query.settled, -1)
  return getTradingSignals(getDatabase(), {
    asset: stringQuery(query.asset),
    action: stringQuery(query.action),
    market: stringQuery(query.market),
    limit,
    settled: settled === 0 || settled === 1 ? settled : -1,
  })
})
