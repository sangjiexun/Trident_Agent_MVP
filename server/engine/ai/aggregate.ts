import type Database from 'better-sqlite3'

export function findActiveParent(
  db: Database.Database,
  category: string,
  asset: string,
  action: string,
): number | null {
  const row = db
    .prepare(
      `
    SELECT id FROM ai_decisions
    WHERE parent_id IS NULL AND market_category = ? AND target_asset = ?
      AND suggested_action = ? AND suggested_action IN ('BUY', 'SELL')
      AND created_at > datetime('now', '-1 hours')
    ORDER BY id DESC LIMIT 1
  `,
    )
    .get(category, asset, action) as { id?: number } | undefined
  return row?.id ?? null
}

export function bumpParentScore(
  db: Database.Database,
  parentId: number,
  childScore: number,
): boolean {
  const row = db.prepare('SELECT sentiment_score FROM ai_decisions WHERE id = ?').get(parentId) as
    | { sentiment_score?: number }
    | undefined
  if (!row) return false
  const parentScore = Number(row.sentiment_score ?? 0)
  if (Math.abs(childScore) <= Math.abs(parentScore) || childScore * parentScore < 0) return false
  db.prepare('UPDATE ai_decisions SET sentiment_score = ? WHERE id = ?').run(
    Number(childScore.toFixed(4)),
    parentId,
  )
  return true
}

export function updateClusterSize(db: Database.Database, parentId: number): number {
  const row = db
    .prepare(
      `
    SELECT COUNT(*) AS count FROM ai_decisions
    WHERE (parent_id = ? OR id = ?)
      AND created_at > datetime('now', '-30 minutes', 'localtime')
  `,
    )
    .get(parentId, parentId) as { count: number }
  db.prepare(
    `
    UPDATE ai_decisions SET cluster_size = ?
    WHERE (parent_id = ? OR id = ?)
      AND created_at > datetime('now', '-30 minutes', 'localtime')
  `,
  ).run(row.count, parentId, parentId)
  return Number(row.count)
}
