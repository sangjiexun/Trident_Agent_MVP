export type SignalAction = 'BUY' | 'SELL' | 'HOLD'
export type MarketCategory = 'CRYPTO' | 'GOLD' | 'OIL' | 'MACRO' | 'OTHER'
export type Binary = 0 | 1
export type TrackedAsset = 'BTC' | 'ETH' | 'SOL' | 'XAU' | 'WTI'

export interface ApiEvent {
  id: number
  timestamp: string
  ai_time: string
  source: string
  news_text: string
  action: SignalAction
  score: number
  reason: string
  market_category: MarketCategory
  target_asset: string
  parent_id: number | null
  child_count: number
  reasoning_path: string
  vip_tag: string
  entry_price: number | null
  exit_price: number | null
  max_price: number | null
  min_price: number | null
  max_price_time: number
  min_price_time: number
  entry_time: string
  is_correct: string
  settled: Binary
  doubao_action: SignalAction
  doubao_reasoning: string
  deepseek_action: string
  deepseek_reasoning: string
  gemini_action: string
  gemini_reasoning: string
  grok_action: string
  grok_reasoning: string
  chatgpt_action: string
  chatgpt_reasoning: string
  prediction_type: string
  event_phase: string
  market_confirmation: string
  expected_horizon: string
  invalidation_condition: string
  decision_context: string
  mfe_pct: number | null
  mae_pct: number | null
  forward_pnl: number | null
  mfe_time_mins: number | null
  cluster_size: number
}

export interface PriceUpdate {
  type: 'price_update'
  asset: 'XAU' | 'WTI'
  price: number
  ts: number
}

export interface TradingSignal {
  id: number
  parent_id: number | null
  child_count: number
  news_time: string
  asset: string
  action: SignalAction
  score: number
  reasoning: string
  reasoning_path: string
  market_category: MarketCategory
  event_strength: string
  direct_catalyst: Binary
  prediction_type: string
  market_confirmation: string
  entry_price: number | null
  exit_price: number | null
  is_correct: string
  settled: Binary
  created_at: string
}

export type LatestSignal = Omit<TradingSignal, 'exit_price' | 'is_correct' | 'settled'>
export type TradingLatest = Record<TrackedAsset, LatestSignal | null>

export interface Kline {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export interface AgentChatRequest {
  user_message: string
  active_market: string
  context: Record<string, unknown>
}

export interface AgentChatReply {
  reply: string
  sql: string
  rows: Array<Record<string, unknown>>
  error: string
}

export interface HealthStatus {
  status: string
  db_path: string
  db_exists: boolean
  sse_clients: number
  engine?: Record<string, string>
}

export interface MarketAssetSnapshot {
  symbol: string
  price: number
  price_str: string
  change_24h_pct: number
  change_24h_str: string
  funding_rate_pct: number
  funding_rate_str: string
  status: 'ok' | 'unavailable'
  status_note?: string
  stats_7d: {
    price_7d_ago: number
    return_7d_pct: number
    return_7d_str: string
    atr_pct: number
    atr_value: number
    atr_str: string
    trend: string
    trend_strength: string
    n_up_days: number
    n_down_days: number
    highest_7d: number
    lowest_7d: number
    range_7d_pct: number
    source_tf?: string
  }
}

export interface MarketSnapshot {
  timestamp: string
  epoch_ms: number
  assets: Record<'BTC' | 'XAU', MarketAssetSnapshot>
  macro: Record<
    string,
    {
      value: number
      change_24h_str: string
      status: string
      note: string
    }
  >
  summary: string
  status: 'ok' | 'partial' | 'down'
}

export interface AiDecisionRow {
  id: number
  news_id: number
  sentiment_score: number
  suggested_action: SignalAction
  reasoning: string
  created_at: string
  status: 'UNREAD' | 'APPROVED' | 'REJECTED' | 'REVIEWED' | 'AUTO_APPROVED'
  market_category: MarketCategory
  target_asset: string
  parent_id: number | null
  child_count: number
  aggregation_key: string
  cluster_size: number
  reasoning_path: string
  vip_tag: string
  doubao_action: SignalAction
  doubao_reasoning: string
  extra_models_consensus: string
  entry_price: number | null
  exit_price: number | null
  max_price: number | null
  min_price: number | null
  max_price_time: number
  min_price_time: number
  is_correct: string
  settled: Binary
  entry_time: string
  prediction_type: string
  event_phase: string
  market_confirmation: string
  expected_horizon: string
  invalidation_condition: string
  decision_context: string
  mfe_pct: number | null
  mae_pct: number | null
  forward_pnl: number | null
  mfe_time_mins: number | null
  event_strength: string
  direct_catalyst: Binary
  timeframe_match: string
}
