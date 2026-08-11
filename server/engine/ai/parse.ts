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
  let action = String(
    input.suggested_action ?? input.action ?? 'HOLD',
  ).toUpperCase() as SignalAction
  if (!validActions.has(action)) action = 'HOLD'
  if (score > 0.3 && action === 'HOLD') action = 'BUY'
  if (score < -0.3 && action === 'HOLD') action = 'SELL'
  const allowedCategory = new Set(['CRYPTO', 'GOLD', 'OIL', 'MACRO', 'OTHER'])
  const marketCategory = String(input.market_category ?? 'OTHER').toUpperCase()
  const metadata = <T extends string>(value: unknown, valid: readonly T[]): T => {
    if (typeof value !== 'string') return valid[valid.length - 1]!
    const lower = value.trim().toLowerCase()
    return valid.find((item) => lower === item || lower.includes(item)) ?? valid[valid.length - 1]!
  }
  return {
    score,
    action,
    reasoning: String(input.reasoning ?? '').slice(0, 80),
    reasoningPath: String(input.reasoning_path ?? '').slice(0, 2000),
    marketCategory: allowedCategory.has(marketCategory) ? marketCategory : 'OTHER',
    targetAsset: String(input.target_asset ?? 'NONE').slice(0, 20),
    predictionType: metadata(input.prediction_type, ['reversal', 'continuation', 'breakout']),
    eventPhase: metadata(input.event_phase, ['early', 'mid', 'late']),
    marketConfirmation: metadata(input.market_confirmation, ['positive', 'negative', 'unknown']),
    expectedHorizon: metadata(input.expected_horizon, ['intraday', '1-3d', '1w+']),
    invalidationCondition: String(input.invalidation_condition ?? ''),
    eventStrength: metadata(input.event_strength, ['low', 'medium', 'high']),
    directCatalyst: Number(input.direct_catalyst ?? 0) ? 1 : 0,
    timeframeMatch: metadata(input.timeframe_match, ['intraday', 'swing', 'macro']),
  }
}

export function parseDecision(raw: string): ParsedDecision {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()
  try {
    const parsed = JSON.parse(cleaned) as Record<string, unknown>
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return normalizeDecision(parsed)
    }
  } catch {
    // Continue through parser fallbacks.
  }
  const repaired = cleaned.trim()
  if (repaired.startsWith('{') && !repaired.endsWith('}')) {
    const complete: string[] = []
    for (const chunk of repaired
      .slice(1)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)) {
      try {
        JSON.parse(`{${chunk}}`)
        complete.push(chunk)
      } catch {
        /* discard truncated field */
      }
    }
    try {
      const parsed = JSON.parse(`{${complete.join(',')}}`) as Record<string, unknown>
      if (complete.length) return normalizeDecision(parsed)
    } catch {
      /* continue to regex */
    }
  }
  const match =
    cleaned.match(/\{[^{}]*"sentiment_score"[^{}]*"suggested_action"[^{}]*"reasoning"[^{}]*\}/s) ??
    cleaned.match(/\{[^{}]*"(?:sentiment_score|suggested_action|reasoning)"[^{}]*\}/s)
  if (match) {
    try {
      return normalizeDecision(JSON.parse(match[0]) as Record<string, unknown>)
    } catch {
      try {
        return normalizeDecision(
          JSON.parse(`${match[0].replace(/,\s*}$/, '')}}`) as Record<string, unknown>,
        )
      } catch {
        /* keyword fallback */
      }
    }
  }
  const lower = cleaned.toLowerCase()
  const action = ['利好', '上涨', '看涨', 'bullish', 'buy'].some((word) => lower.includes(word))
    ? 'BUY'
    : ['利空', '下跌', '看跌', 'bearish', 'sell', '战争', '制裁'].some((word) =>
          lower.includes(word),
        )
      ? 'SELL'
      : 'HOLD'
  return normalizeDecision({
    reasoningPath:
      action === 'BUY'
        ? '关键词推断 → 偏多信号'
        : action === 'SELL'
          ? '关键词推断 → 偏空信号'
          : '关键词推断 → 中性观望',
    suggested_action: action,
    sentiment_score: action === 'BUY' ? 0.4 : action === 'SELL' ? -0.4 : 0.05,
    reasoning:
      action === 'BUY'
        ? '关键词推断:偏多'
        : action === 'SELL'
          ? '关键词推断:偏空'
          : '关键词推断:观望',
  })
}
