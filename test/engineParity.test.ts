import { describe, expect, it } from 'vitest'
import { compute7dStats, buildSnapshotSummary } from '../server/engine/snapshot'
import { parseDecision } from '../server/engine/ai/parse'
import {
  buildUserPrompt,
  SYSTEM_PROMPT,
  JSON_PROMPT_FORCE,
  DOUBAO_SYSTEM_PROMPT,
} from '../server/engine/ai/prompt'
import { JUNK_WORDS, CORE_WORDS } from '../shared/lib/constants'
import { parseFinancialJuicePayload } from '../server/engine/ingest/financialjuice'
import { selectTreeNewsText } from '../server/engine/ingest/treenews'

describe('engine parity helpers', () => {
  it('keeps prompt constants non-empty and preserves context order', () => {
    expect(SYSTEM_PROMPT.length).toBeGreaterThan(4000)
    expect(JSON_PROMPT_FORCE.length).toBeGreaterThan(1000)
    expect(DOUBAO_SYSTEM_PROMPT.length).toBeGreaterThan(200)
    const prompt = buildUserPrompt('HIST', 'MARKET', '2026-01-02 03:04 UTC', 'NEWS')
    expect(prompt.indexOf('HIST')).toBeLessThan(prompt.indexOf('MARKET'))
    expect(prompt.indexOf('MARKET')).toBeLessThan(prompt.indexOf('[新闻时间]'))
    expect(prompt.endsWith('NEWS')).toBe(true)
  })

  it('matches the authoritative keyword table sizes', () => {
    expect(JUNK_WORDS).toHaveLength(121)
    expect(CORE_WORDS).toHaveLength(226)
  })

  it.each([
    ['Strong Bull', [100, 101, 102, 103, 104, 105, 106, 107]],
    ['Strong Bear', [107, 106, 105, 104, 103, 102, 101, 100]],
    ['Bull', [100, 100, 100, 100, 100, 100, 100, 104]],
    ['Bear', [100, 100, 100, 100, 100, 100, 100, 96]],
    ['Ranging', [100, 100, 100, 100, 100, 100, 100, 100.5]],
    ['Mild Bull', [100, 100, 100, 100, 100, 100, 100, 101.5]],
    ['Mild Bear', [100, 100, 100, 100, 100, 100, 100, 98.5]],
  ])('classifies %s trend', (expected, closes) => {
    const candles = closes.map(
      (close, index) =>
        [index, close, close + 1, close - 1, close, 1] as [
          number,
          number,
          number,
          number,
          number,
          number,
        ],
    )
    expect(compute7dStats(candles).trend).toBe(expected)
  })

  it('repairs and falls back malformed model output', () => {
    expect(
      parseDecision('{"sentiment_score":0.8,"suggested_action":"HOLD","reasoning":"x"}').action,
    ).toBe('BUY')
    expect(parseDecision('bullish outlook').score).toBe(0.4)
    expect(
      parseDecision('{"sentiment_score":0.2,"suggested_action":"SELL","reasoning":"x"').score,
    ).toBe(0.2)
  })

  it('uses the Python summary format', () => {
    const asset = {
      symbol: 'BTC/USDT',
      price: 100,
      price_str: '100.00',
      change_24h_pct: 1,
      change_24h_str: '+1.00%',
      funding_rate_pct: 0,
      funding_rate_str: '+0.0000%',
      status: 'ok' as const,
      stats_7d: {
        ...compute7dStats([
          [0, 100, 101, 99, 100, 1],
          [1, 102, 103, 101, 102, 1],
        ]),
        trend: 'Mild Bull',
      },
    }
    const unavailable = { ...asset, symbol: 'XAU/USDT', status: 'unavailable' as const }
    const macro = Object.fromEntries(
      ['dxy', 'us10y', 'oil', 'vix'].map((key) => [
        key,
        { value: 0, change_24h_str: 'N/A', status: 'unavailable', note: '' },
      ]),
    )
    expect(buildSnapshotSummary({ BTC: asset, XAU: unavailable }, macro, 'partial')).toContain(
      '── 市场快照 ──',
    )
  })

  it('extracts all supported Centrifugo payload forms', () => {
    expect(parseFinancialJuicePayload({ 'push.pub': { title: 'BTC rises' } })).toContain(
      'BTC rises',
    )
    expect(parseFinancialJuicePayload({ 'push.data': { body: 'CPI report' } })).toContain(
      'CPI report',
    )
    expect(parseFinancialJuicePayload({ 'result.data': { text: 'Fed speaks' } })).toContain(
      'Fed speaks',
    )
    expect(
      parseFinancialJuicePayload({ result: JSON.stringify({ headline: 'Oil falls' }) }),
    ).toContain('Oil falls')
  })

  it('filters TreeNews handles and short non-financial text', () => {
    expect(selectTreeNewsText({ body: '@onlyhandle' })).toBeUndefined()
    expect(selectTreeNewsText({ body: 'hello' })).toBeUndefined()
    expect(selectTreeNewsText({ body: 'BTC ETF approved' })).toBe('BTC ETF approved')
  })
})
