import type Database from 'better-sqlite3'

const ASSETS = ['BTC', 'XAU'] as const
const ACTIONS = ['BUY', 'SELL'] as const
const TYPES = ['continuation', 'reversal', 'breakout'] as const

export function buildPerformanceContext(db: Database.Database): string {
  const lines = ['[Historical Performance]', 'Similar signals:']
  const query = db.prepare(`
    SELECT COUNT(*) AS n,
      SUM(CASE WHEN is_correct = 'WIN' THEN 1 ELSE 0 END) AS wins,
      SUM(CASE WHEN is_correct = 'LOSS' THEN 1 ELSE 0 END) AS losses,
      AVG(CASE WHEN forward_pnl IS NOT NULL THEN forward_pnl ELSE NULL END) AS avg_pnl
    FROM ai_decisions
    WHERE settled = 1 AND is_correct IN ('WIN', 'LOSS')
      AND target_asset = ? AND suggested_action = ?
      AND created_at >= datetime('now', 'localtime', '-90 days')
  `)
  const byType = db.prepare(`
    SELECT COUNT(*) AS n,
      SUM(CASE WHEN is_correct = 'WIN' THEN 1 ELSE 0 END) AS wins,
      SUM(CASE WHEN is_correct = 'LOSS' THEN 1 ELSE 0 END) AS losses,
      AVG(CASE WHEN forward_pnl IS NOT NULL THEN forward_pnl ELSE NULL END) AS avg_pnl
    FROM ai_decisions
    WHERE settled = 1 AND is_correct IN ('WIN', 'LOSS')
      AND target_asset = ? AND suggested_action = ? AND prediction_type = ?
      AND created_at >= datetime('now', 'localtime', '-90 days')
  `)
  for (const asset of ASSETS) {
    for (const action of ACTIONS) {
      const overall = query.get(asset, action) as {
        n: number
        wins: number
        losses: number
        avg_pnl: number | null
      }
      const n = Number(overall.n ?? 0)
      lines.push(
        `${asset} ${action}: ${n < 8 ? 'Insufficient sample' : `${n} samples, win=${((Number(overall.wins ?? 0) / n) * 100).toFixed(1)}%, avg_pnl=${Number(overall.avg_pnl ?? 0).toFixed(3)}`}`,
      )
      for (const predictionType of TYPES) {
        const row = byType.get(asset, action, predictionType) as {
          n: number
          wins: number
          losses: number
          avg_pnl: number | null
        }
        const count = Number(row.n ?? 0)
        lines.push(
          `  ${predictionType}: ${count < 8 ? 'Insufficient sample' : `${count} samples, win=${((Number(row.wins ?? 0) / count) * 100).toFixed(1)}%, avg_pnl=${Number(row.avg_pnl ?? 0).toFixed(3)}`}`,
        )
      }
    }
  }
  return lines.join('\n')
}
