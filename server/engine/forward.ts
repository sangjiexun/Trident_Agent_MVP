import { getDatabase } from '../db'
import {
  calculateMetrics,
  impactThreshold,
  roundMetrics,
  verdict,
} from '../../shared/lib/signalMath'
import { getCurrentPrice } from './prices'

export async function forwardTracker(signal?: AbortSignal): Promise<void> {
  while (!signal?.aborted) {
    const db = getDatabase()
    const rows = db
      .prepare(
        `
      SELECT id, suggested_action, target_asset, entry_price, entry_time, max_price, min_price,
             max_price_time, min_price_time
      FROM ai_decisions
      WHERE settled=0 AND suggested_action IN ('BUY','SELL') AND entry_price IS NOT NULL
    `,
      )
      .all() as Array<Record<string, unknown>>
    const now = Date.now()
    for (const row of rows) {
      const entry = Number(row.entry_price)
      const entryUnix = new Date(String(row.entry_time || '')).getTime() || now
      const price = await getCurrentPrice(String(row.target_asset || ''))
      const max = Math.max(Number(row.max_price || entry), price || entry)
      const min = Math.min(Number(row.min_price || entry), price || entry)
      const maxTime =
        max > Number(row.max_price || entry) ? now : Number(row.max_price_time || entryUnix)
      const minTime =
        min < Number(row.min_price || entry) ? now : Number(row.min_price_time || entryUnix)
      if (now - entryUnix < 7_200_000) {
        db.prepare(
          'UPDATE ai_decisions SET max_price=?, min_price=?, max_price_time=?, min_price_time=? WHERE id=?',
        ).run(max, min, maxTime, minTime, row.id)
        continue
      }
      const metrics = roundMetrics(
        calculateMetrics(
          String(row.suggested_action) as 'BUY' | 'SELL',
          entry,
          max,
          min,
          price || entry,
          entryUnix,
          maxTime,
          minTime,
        ),
      )
      db.prepare(
        'UPDATE ai_decisions SET exit_price=?, max_price=?, min_price=?, max_price_time=?, min_price_time=?, mfe_pct=?, mae_pct=?, forward_pnl=?, mfe_time_mins=?, is_correct=?, settled=1 WHERE id=?',
      ).run(
        price || entry,
        max,
        min,
        maxTime,
        minTime,
        metrics.mfePct,
        metrics.maePct,
        metrics.pnlPct,
        metrics.mfeTimeMins,
        verdict(
          metrics.mfePct,
          metrics.maePct,
          metrics.mfeTimeMins,
          impactThreshold(String(row.target_asset || '')),
        ),
        row.id,
      )
    }
    await new Promise((resolve) => setTimeout(resolve, 30_000))
  }
}
