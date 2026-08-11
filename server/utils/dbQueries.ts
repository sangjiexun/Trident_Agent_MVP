import type Database from 'better-sqlite3'
import type { TradingLatest } from '../../shared/types/trident'
import { mapApiEvent, mapLatestSignal, mapTradingSignal } from './mappers'

type SqliteDatabase = Database.Database

const EVENT_SELECT = `
  SELECT ad.*, rn.timestamp, rn.source, rn.content AS news_text,
    UPPER(ad.suggested_action) AS action, ad.sentiment_score AS score
  FROM ai_decisions ad
  INNER JOIN raw_news rn ON rn.id = ad.news_id
`

export function getEvents(db: SqliteDatabase) {
  return db
    .prepare(`${EVENT_SELECT} ORDER BY ad.id DESC LIMIT 50`)
    .all()
    .map((row) => mapApiEvent(row as Record<string, unknown>))
}

export function getTradingSignals(
  db: SqliteDatabase,
  query: { asset: string; action: string; market?: string; limit: number; settled: number },
) {
  const clauses = ['1=1']
  const params: Array<string | number> = []
  if (query.asset) {
    clauses.push('UPPER(ad.target_asset) = ?')
    params.push(query.asset.toUpperCase())
  }
  if (query.action) {
    clauses.push('UPPER(ad.suggested_action) = ?')
    params.push(query.action.toUpperCase())
  }
  if (query.market && query.market !== 'ALL') {
    clauses.push('UPPER(ad.market_category) = ?')
    params.push(query.market.toUpperCase())
  }
  if (query.settled >= 0) {
    clauses.push('ad.settled = ?')
    params.push(query.settled)
  }
  const rows = db
    .prepare(
      `
    SELECT ad.id, ad.parent_id, ad.child_count, rn.timestamp AS news_time, UPPER(ad.target_asset) AS asset,
      UPPER(ad.suggested_action) AS action, ad.sentiment_score AS score,
      ad.reasoning, ad.reasoning_path, ad.market_category, ad.event_strength,
      ad.direct_catalyst, ad.prediction_type, ad.market_confirmation,
      ad.entry_price, ad.exit_price, ad.is_correct, ad.settled, ad.created_at
    FROM ai_decisions ad INNER JOIN raw_news rn ON rn.id = ad.news_id
    WHERE ${clauses.join(' AND ')} ORDER BY ad.id DESC LIMIT ?
  `,
    )
    .all(...params, query.limit)
  return rows.map((row) => mapTradingSignal(row as Record<string, unknown>))
}

export function getLatestSignals(db: SqliteDatabase): TradingLatest {
  const result = {} as TradingLatest
  for (const asset of ['BTC', 'ETH', 'XAU', 'WTI', 'SOL'] as const) {
    const row = db
      .prepare(
        `
      SELECT ad.id, rn.timestamp AS news_time, UPPER(ad.target_asset) AS asset,
        UPPER(ad.suggested_action) AS action, ad.sentiment_score AS score,
        ad.reasoning, ad.reasoning_path, ad.market_category, ad.event_strength,
        ad.direct_catalyst, ad.prediction_type, ad.market_confirmation,
        ad.entry_price, ad.created_at
      FROM ai_decisions ad INNER JOIN raw_news rn ON rn.id = ad.news_id
      WHERE UPPER(ad.target_asset) = ? ORDER BY ad.id DESC LIMIT 1
    `,
      )
      .get(asset)
    result[asset] = row ? mapLatestSignal(row as Record<string, unknown>) : null
  }
  return result
}
