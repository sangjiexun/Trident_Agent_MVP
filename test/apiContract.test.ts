import Database from 'better-sqlite3'
import { afterEach, describe, expect, it } from 'vitest'
import { migrate } from '../server/db/migrate'
import { getEvents, getLatestSignals, getTradingSignals } from '../server/utils/dbQueries'
import { mapApiEvent } from '../server/utils/mappers'

const databases: Database.Database[] = []

function fixtureDb() {
  const db = new Database(':memory:')
  migrate(db)
  const news = db
    .prepare(
      `
    INSERT INTO raw_news (source, content, timestamp) VALUES (?, ?, ?)
  `,
    )
    .run('Fixture', '[hash:abcdef0123456789] fixture news', '2026-01-01 12:00:00')
  db.prepare(
    `
    INSERT INTO ai_decisions (
      news_id, sentiment_score, suggested_action, reasoning, target_asset,
      market_category, extra_models_consensus, entry_price, settled, event_strength,
      direct_catalyst
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    news.lastInsertRowid,
    0.75,
    'BUY',
    'reason',
    'BTC',
    'CRYPTO',
    JSON.stringify({ DeepSeek: { action: 'SELL', reasoning: 'fallback override' } }),
    100,
    1,
    'strong',
    1,
  )
  const secondNews = db
    .prepare('INSERT INTO raw_news (source, content) VALUES (?, ?)')
    .run('Fixture', 'second')
  db.prepare(
    `
    INSERT INTO ai_decisions (news_id, sentiment_score, suggested_action, reasoning, target_asset, settled)
    VALUES (?, ?, ?, ?, ?, ?)
  `,
  ).run(secondNews.lastInsertRowid, -0.3, 'SELL', 'second reason', 'ETH', 0)
  databases.push(db)
  return db
}

afterEach(() => {
  while (databases.length) databases.pop()?.close()
})

describe('Nitro API query contracts', () => {
  it('maps events and consensus model overrides to the complete ApiEvent shape', () => {
    const db = fixtureDb()
    const event = getEvents(db).find((item) => item.id === 1)!
    expect(Object.keys(event).sort()).toEqual(
      [
        'action',
        'ai_time',
        'chatgpt_action',
        'chatgpt_reasoning',
        'child_count',
        'cluster_size',
        'decision_context',
        'deepseek_action',
        'deepseek_reasoning',
        'doubao_action',
        'doubao_reasoning',
        'entry_price',
        'entry_time',
        'event_phase',
        'expected_horizon',
        'exit_price',
        'forward_pnl',
        'gemini_action',
        'gemini_reasoning',
        'grok_action',
        'grok_reasoning',
        'id',
        'invalidation_condition',
        'is_correct',
        'mae_pct',
        'market_category',
        'market_confirmation',
        'max_price',
        'max_price_time',
        'mfe_pct',
        'mfe_time_mins',
        'min_price',
        'min_price_time',
        'news_text',
        'parent_id',
        'prediction_type',
        'reason',
        'reasoning_path',
        'score',
        'settled',
        'source',
        'target_asset',
        'timestamp',
        'vip_tag',
      ].sort(),
    )
    expect(event.deepseek_action).toBe('SELL')
    expect(event.news_text).toBe('fixture news')
    expect(event.settled).toBe(1)
  })

  it('applies signal filters, descending order, and limit clamp', () => {
    const db = fixtureDb()
    expect(getTradingSignals(db, { asset: '', action: '', limit: 1, settled: -1 })).toHaveLength(1)
    expect(
      getTradingSignals(db, { asset: 'BTC', action: 'BUY', limit: 200, settled: 1 })[0]?.asset,
    ).toBe('BTC')
    expect(getTradingSignals(db, { asset: '', action: '', limit: 200, settled: 0 })[0]?.asset).toBe(
      'ETH',
    )
  })

  it('returns all five fixed latest keys and omits settlement fields', () => {
    const latest = getLatestSignals(fixtureDb())
    expect(Object.keys(latest)).toEqual(['BTC', 'ETH', 'XAU', 'WTI', 'SOL'])
    expect(latest.BTC).not.toHaveProperty('exit_price')
    expect(latest.BTC).not.toHaveProperty('settled')
    expect(latest.XAU).toBeNull()
  })

  it('uses legacy model columns when consensus JSON is absent', () => {
    const row = {
      id: 1,
      action: 'HOLD',
      timestamp: '',
      created_at: '',
      source: 'x',
      news_text: '',
      score: 0,
      market_category: 'OTHER',
      target_asset: 'NONE',
      parent_id: null,
      child_count: 0,
      reasoning_path: '',
      vip_tag: '',
      entry_price: null,
      exit_price: null,
      max_price: null,
      min_price: null,
      max_price_time: 0,
      min_price_time: 0,
      entry_time: '',
      is_correct: '',
      settled: 0,
      doubao_action: 'HOLD',
      doubao_reasoning: '',
      extra_models_consensus: '',
      deepseek_action: 'BUY',
      deepseek_reasoning: 'legacy',
      gemini_action: 'HOLD',
      gemini_reasoning: '',
      grok_action: 'HOLD',
      grok_reasoning: '',
      chatgpt_action: 'HOLD',
      chatgpt_reasoning: '',
    }
    expect(mapApiEvent(row).deepseek_action).toBe('BUY')
    expect(mapApiEvent(row).deepseek_reasoning).toBe('legacy')
  })

  it('falls back to legacy Doubao columns when consensus JSON is absent', () => {
    const row = {
      id: 1,
      action: 'HOLD',
      timestamp: '',
      created_at: '',
      source: 'x',
      news_text: '',
      score: 0,
      market_category: 'OTHER',
      target_asset: 'NONE',
      parent_id: null,
      child_count: 0,
      reasoning_path: '',
      vip_tag: '',
      entry_price: null,
      exit_price: null,
      max_price: null,
      min_price: null,
      max_price_time: 0,
      min_price_time: 0,
      entry_time: '',
      is_correct: '',
      settled: 0,
      doubao_action: 'SELL',
      doubao_reasoning: 'legacy doubao',
      extra_models_consensus: '',
    }
    expect(mapApiEvent(row).doubao_action).toBe('SELL')
    expect(mapApiEvent(row).doubao_reasoning).toBe('legacy doubao')
  })
})
