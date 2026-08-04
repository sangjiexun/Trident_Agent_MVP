import { defineEventHandler, readBody, setResponseStatus } from 'h3'
import { ingestNews } from '../../engine/ingest/pipeline'

interface NewsBody {
  text?: string
  content?: string
  message?: string
  source?: string
  url?: string
}

export default defineEventHandler(async (event) => {
  const body = await readBody<NewsBody>(event)
  const text = String(body?.text || body?.content || body?.message || '').trim()
  if (!text) {
    setResponseStatus(event, 400)
    return { ok: false, error: 'text is required' }
  }
  const source = String(body?.source || 'tree_news')
    .trim()
    .slice(0, 64)
  const result = await ingestNews({ text, source, url: body?.url })
  if (!result.accepted) {
    setResponseStatus(event, 204)
    return null
  }
  setResponseStatus(event, 200)
  return { ok: true, rowid: result.rowid, vip: result.vip }
})
