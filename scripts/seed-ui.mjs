import Database from 'better-sqlite3'

const path = process.argv[2] || './.tmp-ui.sqlite'
const db = new Database(path)
db.exec(
  `CREATE TABLE IF NOT EXISTS raw_news (id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, content TEXT NOT NULL, timestamp TEXT NOT NULL DEFAULT (datetime('now')), status TEXT NOT NULL DEFAULT 'DONE', is_noise INTEGER NOT NULL DEFAULT 0, relevance_score REAL NOT NULL DEFAULT 0)`,
)
db.exec(
  `CREATE TABLE IF NOT EXISTS ai_decisions (id INTEGER PRIMARY KEY AUTOINCREMENT, news_id INTEGER NOT NULL, sentiment_score REAL NOT NULL, suggested_action TEXT NOT NULL, reasoning TEXT NOT NULL, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'UNREAD', market_category TEXT NOT NULL DEFAULT 'OTHER', target_asset TEXT NOT NULL DEFAULT 'NONE', parent_id INTEGER, child_count INTEGER DEFAULT 0, aggregation_key TEXT DEFAULT '', cluster_size INTEGER DEFAULT 1, reasoning_path TEXT DEFAULT '', vip_tag TEXT DEFAULT '', doubao_action TEXT DEFAULT 'HOLD', doubao_reasoning TEXT DEFAULT '', extra_models_consensus TEXT DEFAULT '', entry_price REAL, exit_price REAL, max_price REAL, min_price REAL, max_price_time INTEGER DEFAULT 0, min_price_time INTEGER DEFAULT 0, is_correct TEXT DEFAULT '', settled INTEGER DEFAULT 0, entry_time TEXT DEFAULT '', prediction_type TEXT DEFAULT 'continuation', event_phase TEXT DEFAULT 'mid', market_confirmation TEXT DEFAULT 'unknown', expected_horizon TEXT DEFAULT '1-3d', invalidation_condition TEXT DEFAULT '', decision_context TEXT DEFAULT '{}', mfe_pct REAL, mae_pct REAL, forward_pnl REAL, mfe_time_mins REAL, event_strength TEXT DEFAULT 'medium', direct_catalyst INTEGER DEFAULT 0, timeframe_match TEXT DEFAULT 'intraday')`,
)
db.exec('DELETE FROM ai_decisions; DELETE FROM raw_news;')
const insertNews = db.prepare(
  'INSERT INTO raw_news(source, content, timestamp, status) VALUES (?, ?, ?, ?)',
)
const insertDecision = db.prepare(
  `INSERT INTO ai_decisions(news_id, sentiment_score, suggested_action, reasoning, created_at, market_category, target_asset, vip_tag, settled, is_correct, entry_price, entry_time, max_price, min_price, mfe_pct, mae_pct, forward_pnl, mfe_time_mins, reasoning_path, decision_context) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
)
const markets = [
  ['CRYPTO', 'BTC'],
  ['CRYPTO', 'ETH'],
  ['CRYPTO', 'SOL'],
  ['GOLD', 'XAU'],
  ['OIL', 'WTI'],
  ['MACRO', 'NONE'],
]
const now = new Date().toISOString()
for (let i = 0; i < 30; i++) {
  const [market, asset] = markets[i % markets.length]
  const action = i % 4 === 0 ? 'SELL' : 'BUY'
  const newsId = insertNews.run(
    `SEED:${i}`,
    `[hash:seed${String(i).padStart(10, '0')}] Market update ${asset} institutional flow`,
    now,
    'DONE',
  ).lastInsertRowid
  insertDecision.run(
    newsId,
    action === 'BUY' ? 0.35 + (i % 5) / 20 : -0.35 - (i % 5) / 20,
    action,
    `Seeded ${action} reasoning for ${asset}`,
    now,
    market,
    asset,
    i % 7 === 0 ? '[VIP:TRUMP]' : '',
    i % 3 === 0 ? 1 : 0,
    i % 3 === 0 ? (i % 2 ? 'LOSS' : 'WIN') : '',
    100 + i,
    now,
    102 + i,
    98 + i,
    2.0,
    1.0,
    1.5,
    15,
    'signal → catalyst → impact',
    JSON.stringify({ seed: true, index: i }),
  )
}
db.close()
console.log(`Seeded ${path}`)
