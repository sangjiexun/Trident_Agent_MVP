import type {
  ApiEvent,
  LatestSignal,
  MarketCategory,
  TradingSignal,
} from '../../shared/types/trident'

type Row = Record<string, unknown>

function value<T>(row: Row, key: string, fallback: T): T {
  const item = row[key]
  return item === undefined || item === null ? fallback : (item as T)
}

function formatTime(input: unknown): string {
  if (!input) return '--'
  const text = String(input)
  const parsed = new Date(text.includes('T') ? text : text.replace(' ', 'T') + 'Z')
  if (Number.isNaN(parsed.getTime())) return text.slice(0, 19) || '--'
  return parsed.toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }).replace(' ', ' ')
}

function consensus(row: Row): Record<string, unknown> {
  const raw = value(row, 'extra_models_consensus', '')
  if (!raw) return {}
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

function modelField(
  row: Row,
  data: Record<string, unknown>,
  name: string,
  field: string,
  fallback: string,
): string {
  const key = Object.keys(data).find((candidate) => candidate.toLowerCase() === name.toLowerCase())
  const entry = key ? data[key] : undefined
  if (entry && typeof entry === 'object') {
    const result = (entry as Record<string, unknown>)[field]
    if (result !== undefined && result !== null) return String(result)
  }
  if (typeof entry === 'string') return entry
  for (const candidate of Object.values(data)) {
    if (candidate && typeof candidate === 'object') {
      const result = (candidate as Record<string, unknown>)[field]
      if (result !== undefined && result !== null && key) {
        const candidateKey = Object.keys(data).find(
          (candidateName) => data[candidateName] === candidate,
        )
        if (candidateKey?.toLowerCase().includes(name.toLowerCase())) return String(result)
      }
    }
  }
  const flattened = Object.entries(data).find(
    ([candidate, candidateValue]) =>
      candidate.toLowerCase() === `${name.toLowerCase()}_${field}` && candidateValue != null,
  )
  if (flattened) return String(flattened[1])
  return value(row, `${name.toLowerCase()}_${field}`, fallback)
}

export function mapApiEvent(row: Row): ApiEvent {
  const votes = consensus(row)
  const market = value(row, 'market_category', 'OTHER').toUpperCase() as MarketCategory
  const action = value(
    row,
    'action',
    value(row, 'suggested_action', 'HOLD'),
  ).toUpperCase() as ApiEvent['action']
  const reason = value(row, 'reason', value(row, 'reasoning', '')).replace(/^\[.*?\]\s*/, '')
  return {
    id: Number(row.id),
    timestamp: formatTime(row.timestamp),
    ai_time: formatTime(row.created_at),
    source: value(row, 'source', 'FinancialJuice'),
    news_text: value(row, 'news_text', '')
      .replace(/\[hash:[a-f0-9]+\]\s*/i, '')
      .slice(0, 100),
    action,
    score: Number(Number(value(row, 'score', value(row, 'sentiment_score', 0))).toFixed(2)),
    reason: reason.slice(0, 80),
    market_category: ['CRYPTO', 'GOLD', 'OIL', 'MACRO', 'OTHER'].includes(market)
      ? market
      : 'OTHER',
    target_asset: value(row, 'target_asset', 'NONE').toUpperCase(),
    parent_id: row.parent_id == null ? null : Number(row.parent_id),
    child_count: Number(value(row, 'child_count', 0)),
    reasoning_path: value(row, 'reasoning_path', '').slice(0, 200),
    vip_tag: value(row, 'vip_tag', ''),
    entry_price: row.entry_price == null ? null : Number(row.entry_price),
    exit_price: row.exit_price == null ? null : Number(row.exit_price),
    max_price: row.max_price == null ? null : Number(row.max_price),
    min_price: row.min_price == null ? null : Number(row.min_price),
    max_price_time: Number(value(row, 'max_price_time', 0)),
    min_price_time: Number(value(row, 'min_price_time', 0)),
    entry_time: value(row, 'entry_time', ''),
    is_correct: value(row, 'is_correct', ''),
    settled: Number(value(row, 'settled', 0)) as 0 | 1,
    doubao_action: value(row, 'doubao_action', 'HOLD') as ApiEvent['doubao_action'],
    doubao_reasoning: value(row, 'doubao_reasoning', ''),
    deepseek_action: modelField(row, votes, 'DeepSeek', 'action', 'HOLD'),
    deepseek_reasoning: modelField(row, votes, 'DeepSeek', 'reasoning', ''),
    gemini_action: modelField(row, votes, 'Gemini', 'action', 'HOLD'),
    gemini_reasoning: modelField(row, votes, 'Gemini', 'reasoning', ''),
    grok_action: modelField(row, votes, 'Grok', 'action', 'HOLD'),
    grok_reasoning: modelField(row, votes, 'Grok', 'reasoning', ''),
    chatgpt_action: modelField(row, votes, 'ChatGPT', 'action', 'HOLD'),
    chatgpt_reasoning: modelField(row, votes, 'ChatGPT', 'reasoning', ''),
    prediction_type: value(row, 'prediction_type', 'continuation'),
    event_phase: value(row, 'event_phase', 'mid'),
    market_confirmation: value(row, 'market_confirmation', 'unknown'),
    expected_horizon: value(row, 'expected_horizon', '1-3d'),
    invalidation_condition: value(row, 'invalidation_condition', ''),
    decision_context: value(row, 'decision_context', '{}'),
    mfe_pct: row.mfe_pct == null ? null : Number(row.mfe_pct),
    mae_pct: row.mae_pct == null ? null : Number(row.mae_pct),
    forward_pnl: row.forward_pnl == null ? null : Number(row.forward_pnl),
    mfe_time_mins: row.mfe_time_mins == null ? null : Number(row.mfe_time_mins),
    cluster_size: Number(value(row, 'cluster_size', 1)),
  }
}

export function mapTradingSignal(row: Row): TradingSignal {
  return {
    id: Number(row.id),
    parent_id: row.parent_id == null ? null : Number(row.parent_id),
    child_count: Number(value(row, 'child_count', 0)),
    news_time: String(value(row, 'news_time', '')),
    asset: String(value(row, 'asset', '')),
    action: String(value(row, 'action', 'HOLD')).toUpperCase() as TradingSignal['action'],
    score: Number(value(row, 'score', 0)),
    reasoning: value(row, 'reasoning', ''),
    reasoning_path: value(row, 'reasoning_path', ''),
    market_category: value(row, 'market_category', 'OTHER') as MarketCategory,
    event_strength: value(row, 'event_strength', 'medium'),
    direct_catalyst: Number(value(row, 'direct_catalyst', 0)) as 0 | 1,
    prediction_type: value(row, 'prediction_type', 'continuation'),
    market_confirmation: value(row, 'market_confirmation', 'unknown'),
    entry_price: row.entry_price == null ? null : Number(row.entry_price),
    exit_price: row.exit_price == null ? null : Number(row.exit_price),
    is_correct: value(row, 'is_correct', ''),
    settled: Number(value(row, 'settled', 0)) as 0 | 1,
    created_at: value(row, 'created_at', ''),
  }
}

export function mapLatestSignal(row: Row): LatestSignal {
  const signal = mapTradingSignal(row)
  const { exit_price: _exit, is_correct: _correct, settled: _settled, ...latest } = signal
  return latest
}
