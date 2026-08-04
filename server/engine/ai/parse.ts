import type { SignalAction } from '../../../shared/types/trident'

export interface ParsedDecision {
  score: number
  action: SignalAction
  reasoning: string
  reasoningPath: string
  marketCategory: string
  targetAsset: string
  predictionType: string
  eventPhase: string
  marketConfirmation: string
  expectedHorizon: string
  invalidationCondition: string
  eventStrength: string
  directCatalyst: 0 | 1
  timeframeMatch: string
  error?: string
}

const validActions = new Set<SignalAction>(['BUY', 'SELL', 'HOLD'])

export function normalizeDecision(input: Record<string, unknown>): ParsedDecision {
  let score = Number(input.sentiment_score ?? input.score ?? 0.05)
  if (!Number.isFinite(score)) score = 0.05
  score = Math.max(-1, Math.min(1, score))
  if (Math.abs(score) < 0.001) score = 0.05
  let action = String(input.suggested_action ?? input.action ?? 'HOLD').toUpperCase() as SignalAction
  if (!validActions.has(action)) action = 'HOLD'
  if (score > 0.3 && action === 'HOLD') action = 'BUY'
  if (score < -0.3 && action === 'HOLD') action = 'SELL'
  const allowedCategory = new Set(['CRYPTO', 'GOLD', 'OIL', 'MACRO', 'OTHER'])
  const marketCategory = String(input.market_category ?? 'OTHER').toUpperCase()
  return {
    score,
    action,
    reasoning: String(input.reasoning ?? '').slice(0, 80),
    reasoningPath: String(input.reasoning_path ?? '').slice(0, 2000),
    marketCategory: allowedCategory.has(marketCategory) ? marketCategory : 'OTHER',
    targetAsset: String(input.target_asset ?? 'NONE').slice(0, 20),
    predictionType: String(input.prediction_type ?? 'continuation'),
    eventPhase: String(input.event_phase ?? 'mid'),
    marketConfirmation: String(input.market_confirmation ?? 'unknown'),
    expectedHorizon: String(input.expected_horizon ?? '1-3d'),
    invalidationCondition: String(input.invalidation_condition ?? ''),
    eventStrength: ['low', 'medium', 'high'].includes(String(input.event_strength)) ? String(input.event_strength) : 'high',
    directCatalyst: Number(input.direct_catalyst ?? 0) ? 1 : 0,
    timeframeMatch: ['intraday', 'swing', 'macro'].includes(String(input.timeframe_match)) ? String(input.timeframe_match) : 'macro',
  }
}

export function parseDecision(raw: string): ParsedDecision {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>
    return normalizeDecision(parsed)
  } catch {
    const action = /\b(bullish|buy|long)\b/i.test(cleaned) ? 'BUY' : /\b(bearish|sell|short)\b/i.test(cleaned) ? 'SELL' : 'HOLD'
    return normalizeDecision({ suggested_action: action, sentiment_score: action === 'BUY' ? 0.4 : action === 'SELL' ? -0.4 : 0.05, reasoning: cleaned.slice(0, 80) })
  }
}
