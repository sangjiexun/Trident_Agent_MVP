import { getDatabase } from '../../db'
import { mapApiEvent } from '../../utils/mappers'
import { eventBus } from '../../utils/eventBus'
import { BATCH_SIZE, VIP_SCORE_BOOST } from '../../../shared/lib/constants'
import { getMarketSnapshot } from '../snapshot'
import { sendFeishuAlert } from '../alerts'
import { getCurrentPrice } from '../prices'
import { detectVip } from '../utils'
import { buildUserPrompt, SYSTEM_PROMPT } from './prompt'
import { parseDecision } from './parse'
import { buildPerformanceContext } from './performance'
import { bumpParentScore, findActiveParent, updateClusterSize } from './aggregate'

interface RawNewsRow {
  id: number
  content: string
  timestamp: string
  source: string
}
class Semaphore {
  private active = 0
  private queue: Array<() => void> = []
  constructor(private readonly limit: number) {}
  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.active >= this.limit) await new Promise<void>((resolve) => this.queue.push(resolve))
    this.active++
    try {
      return await task()
    } finally {
      this.active--
      const next = this.queue.shift()
      if (next) next()
    }
  }
}
const llmSemaphore = new Semaphore(8)
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
function timestampShanghai(): string {
  return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().replace('Z', '+08:00')
}

function formatEventTime(timestamp: string): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return timestamp
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')} ${String(date.getUTCHours()).padStart(2, '0')}:${String(date.getUTCMinutes()).padStart(2, '0')} UTC`
}

export async function callModel(
  text: string,
  snapshot: string,
  performance: string,
  timestamp: string,
): Promise<string> {
  const key = process.env.OPENROUTER_API_KEY?.trim()
  if (!key) throw new Error('OPENROUTER_API_KEY is not configured')
  let lastError: unknown
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
          'X-Title': 'Trident-Agent',
        },
        body: JSON.stringify({
          model: 'moonshotai/kimi-k3',
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            {
              role: 'user',
              content: buildUserPrompt(performance, snapshot, formatEventTime(timestamp), text),
            },
          ],
          max_tokens: 2048,
          temperature: 0.1,
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(45_000),
      })
      if (response.status === 429) {
        if (attempt < 3) {
          await sleep([5000, 10000, 20000][attempt]!)
        }
        continue
      }
      if (!response.ok) throw new Error(`LLM HTTP ${response.status}`)
      const body = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>
      }
      return body.choices?.[0]?.message?.content ?? '{}'
    } catch (error) {
      lastError = error
      if (attempt < 3) await sleep([5000, 10000, 20000][attempt]!)
    }
  }
  throw lastError instanceof Error ? lastError : new Error('LLM request failed')
}

export function claimBatch(): RawNewsRow[] {
  const db = getDatabase()
  try {
    db.exec('BEGIN IMMEDIATE')
    const rows = db
      .prepare(
        "SELECT id, content, timestamp, source FROM raw_news WHERE status='PENDING' AND is_noise=0 ORDER BY id ASC LIMIT ?",
      )
      .all(BATCH_SIZE) as RawNewsRow[]
    if (rows.length) {
      db.prepare(
        `UPDATE raw_news SET status='PROCESSING' WHERE id IN (${rows.map(() => '?').join(',')})`,
      ).run(...rows.map((row) => row.id))
    }
    db.exec('COMMIT')
    return rows
  } catch {
    try {
      db.exec('ROLLBACK')
    } catch {
      /* transaction was not acquired */
    }
    return []
  }
}

function aggregateDecision(
  db: ReturnType<typeof getDatabase>,
  id: number,
  decision: ReturnType<typeof parseDecision>,
): number | null {
  if (!['BUY', 'SELL'].includes(decision.action) || Math.abs(decision.score) < 0.25) return null
  const key = `${decision.marketCategory}|${decision.targetAsset}|${decision.action}`
  const parentId = findActiveParent(
    db,
    decision.marketCategory,
    decision.targetAsset,
    decision.action,
  )
  if (parentId == null) {
    db.prepare('UPDATE ai_decisions SET aggregation_key = ? WHERE id = ?').run(key, id)
    return null
  }
  db.prepare(
    'UPDATE ai_decisions SET parent_id = ?, aggregation_key = ?, child_count = 0 WHERE id = ?',
  ).run(parentId, '', id)
  db.prepare('UPDATE ai_decisions SET child_count = child_count + 1 WHERE id = ?').run(parentId)
  bumpParentScore(db, parentId, decision.score)
  updateClusterSize(db, parentId)
  return parentId
}

export async function aiWorker(signal?: AbortSignal): Promise<void> {
  while (!signal?.aborted) {
    const batch = claimBatch()
    if (!batch.length) {
      await sleep(1000)
      continue
    }
    const db = getDatabase()
    const snapshot = await getMarketSnapshot().catch(() => null)
    const market = snapshot?.status === 'down' ? '' : (snapshot?.summary ?? '')
    const performance = buildPerformanceContext(db)
    await Promise.all(
      batch.map((news) =>
        llmSemaphore.run(async () => {
          try {
            const newsText = news.content.replace(/^\[hash:[a-f0-9]+\]\s*/i, '')
            const raw = await callModel(newsText, market, performance, news.timestamp)
            const parsed = parseDecision(raw)
            const { vipTag } = detectVip(newsText)
            const decision = { ...parsed }
            if (vipTag && ['BUY', 'SELL'].includes(decision.action)) {
              const boosted = Number((decision.score * VIP_SCORE_BOOST).toFixed(4))
              if (Math.abs(boosted) <= 1) decision.score = boosted
            }
            const context =
              snapshot?.status === 'down'
                ? { status: 'down', cooldown: true }
                : (snapshot ?? { error: 'snapshot unavailable', status: 'down' })
            const createdAt = timestampShanghai()
            const result = db
              .prepare(
                `INSERT INTO ai_decisions (news_id, sentiment_score, suggested_action, reasoning, created_at, status, market_category, target_asset, parent_id, child_count, aggregation_key, reasoning_path, vip_tag, entry_time, event_strength, direct_catalyst, prediction_type, event_phase, market_confirmation, expected_horizon, invalidation_condition, timeframe_match, decision_context, extra_models_consensus) VALUES (?, ?, ?, ?, ?, 'UNREAD', ?, ?, NULL, 0, '', ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              )
              .run(
                news.id,
                decision.score,
                decision.action,
                decision.reasoning,
                createdAt,
                decision.marketCategory,
                decision.targetAsset,
                decision.reasoningPath,
                vipTag,
                decision.eventStrength,
                decision.directCatalyst,
                decision.predictionType,
                decision.eventPhase,
                decision.marketConfirmation,
                decision.expectedHorizon,
                decision.invalidationCondition,
                decision.timeframeMatch,
                JSON.stringify(context),
                JSON.stringify({
                  Kimi: {
                    action: decision.action,
                    score: decision.score,
                    reasoning: decision.reasoning,
                  },
                }),
              )
            const decisionId = Number(result.lastInsertRowid)
            const parentId = aggregateDecision(db, decisionId, decision)
            const nowTs = timestampShanghai()
            if (['BUY', 'SELL'].includes(decision.action)) {
              const entryPrice = await getCurrentPrice(decision.targetAsset)
              if (entryPrice != null) {
                db.prepare(
                  'UPDATE ai_decisions SET entry_price = ?, entry_time = ? WHERE id = ?',
                ).run(entryPrice, nowTs, decisionId)
              }
              if (parentId != null) {
                const parent = db
                  .prepare('SELECT entry_price FROM ai_decisions WHERE id = ?')
                  .get(parentId) as { entry_price?: number | null } | undefined
                if (parent?.entry_price == null) {
                  const parentPrice = entryPrice ?? (await getCurrentPrice(decision.targetAsset))
                  if (parentPrice != null) {
                    db.prepare(
                      'UPDATE ai_decisions SET entry_price = ?, entry_time = ? WHERE id = ?',
                    ).run(parentPrice, nowTs, parentId)
                  }
                }
              }
            }
            db.prepare("UPDATE raw_news SET status='DONE' WHERE id=?").run(news.id)
            const row = db
              .prepare(
                'SELECT ai.*, raw.source, raw.content AS news_text, raw.timestamp FROM ai_decisions ai JOIN raw_news raw ON raw.id=ai.news_id WHERE ai.id=?',
              )
              .get(decisionId) as Record<string, unknown>
            const event = mapApiEvent(row)
            eventBus.publishDecision(event)
            void sendFeishuAlert(
              event.news_text,
              event.action,
              event.score,
              event.reason,
              event.timestamp,
            )
          } catch (error) {
            db.prepare("UPDATE raw_news SET status='FAILED' WHERE id=?").run(news.id)
            console.warn('[AI] decision failed', error)
          }
        }),
      ),
    )
  }
}
