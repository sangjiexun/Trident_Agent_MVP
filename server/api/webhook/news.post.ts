import { createHash } from 'node:crypto'
import { defineEventHandler, readBody, setResponseStatus } from 'h3'
import { CORE_WORDS, JUNK_WORDS, VIP_KOLS } from '../../../shared/lib/constants'
import { getDatabase } from '../../db'

interface NewsBody {
  text?: string
  content?: string
  message?: string
  source?: string
  url?: string
}

function detectVip(text: string): string {
  for (const [name, words] of Object.entries(VIP_KOLS)) {
    if (words.some(word => text.toLowerCase().includes(word.toLowerCase()))) return `[VIP:${name}]`
  }
  return ''
}

export default defineEventHandler(async (event) => {
  const body = await readBody<NewsBody>(event)
  const text = String(body?.text || body?.content || body?.message || '').trim()
  if (!text) {
    setResponseStatus(event, 400)
    return { ok: false, error: 'text is required' }
  }
  const source = String(body?.source || 'tree_news').trim().slice(0, 64)
  const lower = text.toLowerCase()
  if (JUNK_WORDS.some(word => lower.includes(word.toLowerCase()))) {
    setResponseStatus(event, 204)
    return null
  }
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 16)
  const db = getDatabase()
  const duplicate = db.prepare('SELECT id FROM raw_news WHERE content LIKE ? LIMIT 1').get(`[hash:${hash}]%`)
  if (duplicate) {
    setResponseStatus(event, 204)
    return null
  }
  const vip = detectVip(text)
  const sourceLabel = `WEB:${source}${vip ? ` ${vip}` : ''}`
  const cleaned = `[hash:${hash}] ${text.slice(0, 500)}`
  const isCore = CORE_WORDS.some(word => lower.includes(word.toLowerCase()))
  const result = db.prepare(`
    INSERT INTO raw_news (source, content, timestamp, status, is_noise, relevance_score)
    VALUES (?, ?, datetime('now','localtime'), 'PENDING', 0, ?)
  `).run(sourceLabel, cleaned, isCore ? 0.9 : 0)
  setResponseStatus(event, 200)
  return { ok: true, rowid: Number(result.lastInsertRowid), vip }
})
