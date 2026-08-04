import { getDatabase } from '../../db'
import { mapApiEvent } from '../../utils/mappers'
import { eventBus } from '../../utils/eventBus'
import { BATCH_SIZE } from '../../../shared/lib/constants'
import { getMarketSnapshot } from '../snapshot'
import { sendFeishuAlert } from '../alerts'
import { parseDecision } from './parse'

interface RawNewsRow { id: number; content: string; timestamp: string; source: string }

async function callModel(text: string, snapshot: string): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY?.trim()
  if (!key) return JSON.stringify({ suggested_action: 'HOLD', sentiment_score: 0.05, reasoning: 'LLM unavailable' })
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'moonshotai/kimi-k3',
      messages: [{ role: 'system', content: 'Return a JSON object with sentiment_score, suggested_action, reasoning, market_category, target_asset.' }, { role: 'user', content: `${snapshot}\n${text.slice(0, 2000)}` }],
      max_tokens: 2048,
      temperature: 0.1,
      response_format: { type: 'json_object' },
    }),
    signal: AbortSignal.timeout(45_000),
  })
  if (!response.ok) throw new Error(`LLM HTTP ${response.status}`)
  const body = await response.json() as { choices?: Array<{ message?: { content?: string } }> }
  return body.choices?.[0]?.message?.content || '{}'
}

function claimBatch(): RawNewsRow[] {
  const db = getDatabase()
  const transaction = db.transaction(() => {
    const rows = db.prepare("SELECT id, content, timestamp, source FROM raw_news WHERE status='PENDING' AND is_noise=0 ORDER BY id ASC LIMIT ?").all(BATCH_SIZE) as RawNewsRow[]
    if (rows.length) db.prepare(`UPDATE raw_news SET status='PROCESSING' WHERE id IN (${rows.map(() => '?').join(',')})`).run(...rows.map(row => row.id))
    return rows
  })
  try {
    return transaction()
  } catch {
    return []
  }
}

export async function aiWorker(signal?: AbortSignal): Promise<void> {
  while (!signal?.aborted) {
    const batch = claimBatch()
    if (!batch.length) {
      await new Promise(resolve => setTimeout(resolve, 1000))
      continue
    }
    const snapshot = await getMarketSnapshot()
    const db = getDatabase()
    for (const news of batch) {
      try {
        const raw = await callModel(news.content, snapshot.status === 'down' ? '' : snapshot.summary)
        const decision = parseDecision(raw)
        const result = db.prepare(`
          INSERT INTO ai_decisions
          (news_id, sentiment_score, suggested_action, reasoning, status, market_category, target_asset,
           reasoning_path, entry_time, event_strength, direct_catalyst, prediction_type, event_phase,
           market_confirmation, expected_horizon, invalidation_condition, decision_context)
          VALUES (?, ?, ?, ?, 'UNREAD', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(news.id, decision.score, decision.action, decision.reasoning, decision.marketCategory, decision.targetAsset,
          decision.reasoningPath, news.timestamp, decision.eventStrength, decision.directCatalyst, decision.predictionType,
          decision.eventPhase, decision.marketConfirmation, decision.expectedHorizon, decision.invalidationCondition,
          JSON.stringify(snapshot.status === 'down' ? { status: 'down', cooldown: true } : snapshot))
        db.prepare("UPDATE raw_news SET status='DONE' WHERE id=?").run(news.id)
        const row = db.prepare(`
          SELECT ai.*, raw.source, raw.content AS news_text, raw.timestamp
          FROM ai_decisions ai JOIN raw_news raw ON raw.id=ai.news_id WHERE ai.id=?
        `).get(Number(result.lastInsertRowid)) as Record<string, unknown>
        const event = mapApiEvent(row)
        eventBus.publishDecision(event)
        void sendFeishuAlert(event.news_text, event.action, event.score, event.reason, event.timestamp)
      } catch (error) {
        db.prepare("UPDATE raw_news SET status='FAILED' WHERE id=?").run(news.id)
        console.warn('[AI] decision failed', error)
      }
    }
  }
}
