import { getDatabase } from '../../db'
import { evaluateNews } from '../filter'
import { detectVip, cleanHtml, contentHash, isContentJunk } from '../utils'
import { isEnglishText, translateNews } from '../translate'

export interface IngestInput {
  text: string
  source: string
  url?: string
}

export interface IngestResult {
  accepted: boolean
  rowid?: number
  vip: string
  reason?: string
}

export async function ingestNews(input: IngestInput): Promise<IngestResult> {
  const cleaned = cleanHtml(input.text)
  if (isContentJunk(cleaned) || /^https?:\/\//i.test(cleaned)) {
    return { accepted: false, vip: '', reason: 'junk' }
  }
  const hash = contentHash('', input.url || '', cleaned)
  const db = getDatabase()
  const duplicate = db
    .prepare('SELECT id FROM raw_news WHERE content LIKE ? LIMIT 1')
    .get(`[hash:${hash}]%`) as { id: number } | undefined
  if (duplicate) return { accepted: false, vip: '', reason: 'duplicate' }
  const translated = isEnglishText(cleaned) ? await translateNews(cleaned) : cleaned
  const filter = await evaluateNews(translated)
  if (filter.is_noise) return { accepted: false, vip: '', reason: 'noise' }
  const { vipTag } = detectVip(translated)
  const content = `[hash:${hash}] ${translated.slice(0, 500)}${vipTag ? ` ${vipTag}` : ''}`
  const source =
    input.source === 'FinancialJuice'
      ? 'WS:financialjuice'
      : input.source === 'TreeNews'
        ? 'WS:treenews'
        : `WEB:${input.source || 'unknown'}`
  const result = db
    .prepare(
      'INSERT INTO raw_news (source, content, status, is_noise, relevance_score) VALUES (?, ?, ?, ?, ?)',
    )
    .run(source, content, 'PENDING', 0, filter.relevance_score)
  return { accepted: true, rowid: Number(result.lastInsertRowid), vip: vipTag }
}
