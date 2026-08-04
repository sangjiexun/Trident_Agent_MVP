import { defineEventHandler, readBody } from 'h3'
import { getDatabase } from '../db'
import { assertReadonlySql } from '../utils/sqlGuard'

interface RequestBody {
  user_message?: string
  active_market?: string
  context?: Record<string, unknown>
}

const SCHEMA = `SQLite tables: raw_news(id, source, content, timestamp, status, is_noise, relevance_score);
ai_decisions(id, news_id, sentiment_score, suggested_action, reasoning, created_at, status,
market_category, target_asset, parent_id, child_count, aggregation_key, cluster_size,
reasoning_path, vip_tag, doubao_action, doubao_reasoning, extra_models_consensus,
entry_price, exit_price, max_price, min_price, max_price_time, min_price_time, is_correct,
settled, entry_time, prediction_type, event_phase, market_confirmation, expected_horizon,
invalidation_condition, decision_context, mfe_pct, mae_pct, forward_pnl, mfe_time_mins,
event_strength, direct_catalyst, timeframe_match).`

async function askLlm(
  baseUrl: string,
  apiKey: string,
  model: string,
  messages: Array<{ role: string; content: string }>,
): Promise<string> {
  if (!apiKey) throw new Error('LLM API key is not configured')
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model, messages, temperature: 0.1, max_tokens: 1024 }),
    signal: AbortSignal.timeout(45000),
  })
  if (!response.ok) throw new Error(`LLM request failed: ${response.status}`)
  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> }
  return data.choices?.[0]?.message?.content?.trim() || ''
}

function cleanRows(rows: Array<Record<string, unknown>>) {
  const excluded = new Set([
    'reasoning',
    'reasoning_path',
    'extra_models_consensus',
    'news_text',
    'content',
    'doubao_reasoning',
    'doubao_action',
  ])
  return rows.map((row) =>
    Object.fromEntries(Object.entries(row).filter(([key]) => !excluded.has(key))),
  )
}

export default defineEventHandler(async (event) => {
  const body = await readBody<RequestBody>(event)
  const userMessage = typeof body?.user_message === 'string' ? body.user_message.trim() : ''
  if (!userMessage) return { reply: '', sql: '', rows: [], error: 'user_message is required' }
  const baseUrl = String(
    process.env.AGENT_LLM_BASE_URL ||
      process.env.DEEPSEEK_BASE_URL ||
      'https://api.deepseek.com/v1',
  )
  const apiKey = String(process.env.AGENT_LLM_API_KEY || process.env.DEEPSEEK_API_KEY || '')
  const model = String(process.env.AGENT_LLM_MODEL || process.env.DEEPSEEK_MODEL || 'deepseek-chat')
  let generated: string
  try {
    generated = await askLlm(baseUrl, apiKey, model, [
      {
        role: 'system',
        content: `You are a read-only SQL assistant. Return JSON {"reply":"...","sql":"..."}. ${SCHEMA} Never use system tables. Empty sql for casual chat.`,
      },
      { role: 'user', content: `${userMessage}\nActive market: ${body.active_market || 'ALL'}` },
    ])
  } catch (error) {
    return { reply: '暂时无法连接数据助手。', sql: '', rows: [], error: String(error) }
  }
  let parsed: { reply?: string; sql?: string }
  try {
    parsed = JSON.parse(generated.replace(/^```json\s*|\s*```$/g, ''))
  } catch {
    parsed = { reply: generated, sql: '' }
  }
  const sql = String(parsed.sql || '').trim()
  if (!sql) return { reply: String(parsed.reply || ''), sql: '', rows: [], error: '' }
  try {
    assertReadonlySql(sql)
    const rows = getDatabase().prepare(sql).all() as Array<Record<string, unknown>>
    const visibleRows = cleanRows(rows)
    let reply = String(parsed.reply || `${rows.length} 条记录。`)
    if (rows.length && apiKey) {
      try {
        reply = await askLlm(baseUrl, apiKey, model, [
          { role: 'system', content: '请用简洁中文总结查询结果，不要输出 SQL。' },
          { role: 'user', content: JSON.stringify({ question: userMessage, rows: visibleRows }) },
        ])
      } catch {
        /* Keep first-pass reply when summary fails. */
      }
    }
    return { reply, sql, rows: visibleRows, error: '' }
  } catch (error) {
    return { reply: '查询未执行。', sql, rows: [], error: String(error) }
  }
})
