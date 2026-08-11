import { createHash } from 'node:crypto'
import { CORE_WORDS, JUNK_WORDS, VIP_KOLS } from '../../shared/lib/constants'

const HASH_PREFIX = /^\[hash:[a-f0-9]{16}\]\s*/i
const CONTENT_BLACKLIST = ['test message', 'placeholder', 'lorem ipsum', 'coming soon']

export function cleanHtml(raw: string): string {
  return raw.replace(/<[^>]+>/g, '').trim()
}

export function contentHash(title: string, url: string, body: string): string {
  return createHash('sha256')
    .update(`${title.trim()}||${url.trim()}||${body.slice(0, 200).trim()}`, 'utf8')
    .digest('hex')
    .slice(0, 16)
}

export function isContentJunk(text: string): boolean {
  const value = text.trim()
  if (!value || value.length < 12) return true
  if (CONTENT_BLACKLIST.some((keyword) => value.toLowerCase().includes(keyword))) return true
  if (/^@[\w.-]+$/.test(value) || /^[\w .-]+\s*\(@[\w.-]+\):?$/.test(value)) return true
  return false
}

export function detectVip(text: string): { vipTag: string; matchedKeyword: string } {
  const lower = text.toLowerCase()
  for (const [tag, keywords] of Object.entries(VIP_KOLS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword.toLowerCase())) {
        return { vipTag: `[VIP:${tag}]`, matchedKeyword: keyword }
      }
    }
  }
  return { vipTag: '', matchedKeyword: '' }
}

export function stripHashPrefix(text: string): string {
  return text.replace(HASH_PREFIX, '')
}

export function looksFinancial(text: string): boolean {
  const lower = stripHashPrefix(text).toLowerCase().slice(0, 500)
  return [...CORE_WORDS, ...JUNK_WORDS].some((keyword) => lower.includes(keyword.toLowerCase()))
}

export function extractText(value: unknown): string[] {
  const keys = [
    'title',
    'headline',
    'body',
    'text',
    'content',
    'summary',
    'description',
    'name',
    'message',
  ]
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return []
    try {
      const parsed: unknown = JSON.parse(trimmed)
      if (parsed && typeof parsed === 'object') return extractText(parsed)
    } catch {
      return [trimmed]
    }
    return [trimmed]
  }
  if (!value || typeof value !== 'object') return []
  const record = value as Record<string, unknown>
  const values = keys.flatMap((key) => extractText(record[key]))
  return values.length ? values : Object.values(record).flatMap(extractText)
}
