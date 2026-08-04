import {
  CORE_WORDS,
  FILTER_MAX_TOKENS,
  FILTER_MODEL,
  FILTER_TEMPERATURE,
  FILTER_TIMEOUT_SECONDS,
  JUNK_WORDS,
} from '../../../shared/lib/constants'
import { stripHashPrefix } from '../utils'

export interface FilterResult {
  is_noise: 0 | 1
  relevance_score: number
  status: 'FILTERED' | 'PENDING'
  layer: 'L1' | 'L2'
  verdict: 'JUNK' | 'CORE' | 'AI'
  matched_keyword: string
  elapsed_ms?: number
}

export function l1Classify(text: string): FilterResult | null {
  const clean = stripHashPrefix(text).toLowerCase().slice(0, 500)
  for (const keyword of JUNK_WORDS) {
    if (clean.includes(keyword.toLowerCase())) {
      return {
        is_noise: 1,
        relevance_score: 0,
        status: 'FILTERED',
        layer: 'L1',
        verdict: 'JUNK',
        matched_keyword: keyword,
      }
    }
  }
  for (const keyword of CORE_WORDS) {
    if (clean.includes(keyword.toLowerCase())) {
      return {
        is_noise: 0,
        relevance_score: 0.9,
        status: 'PENDING',
        layer: 'L1',
        verdict: 'CORE',
        matched_keyword: keyword,
      }
    }
  }
  return null
}

async function l2Classify(text: string): Promise<FilterResult> {
  const key = process.env.OPENROUTER_API_KEY?.trim()
  if (!key) {
    return {
      is_noise: 1,
      relevance_score: 0,
      status: 'FILTERED',
      layer: 'L2',
      verdict: 'JUNK',
      matched_keyword: '',
    }
  }
  const controller = new AbortController()
  const timer = setTimeout(
    () => controller.abort(),
    Number(process.env.REALTIME_FILTER_TIMEOUT_S ?? FILTER_TIMEOUT_SECONDS) * 1000,
  )
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        'X-Title': 'Trident-RealtimeFilter',
      },
      body: JSON.stringify({
        model: process.env.REALTIME_FILTER_MODEL || FILTER_MODEL,
        messages: [
          {
            role: 'system',
            content: 'Classify whether this financial news is relevant. Output only 0 or 1.',
          },
          { role: 'user', content: text.slice(0, 500) },
        ],
        max_tokens: FILTER_MAX_TOKENS,
        temperature: FILTER_TEMPERATURE,
      }),
      signal: controller.signal,
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const body = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> }
    const answer = body.choices?.[0]?.message?.content?.match(/[01]/)?.[0]
    if (answer === '1') {
      return {
        is_noise: 0,
        relevance_score: 0.5,
        status: 'PENDING',
        layer: 'L2',
        verdict: 'AI',
        matched_keyword: '',
      }
    }
  } catch {
    // L2 failures intentionally default to noise.
  } finally {
    clearTimeout(timer)
  }
  return {
    is_noise: 1,
    relevance_score: 0,
    status: 'FILTERED',
    layer: 'L2',
    verdict: 'JUNK',
    matched_keyword: '',
  }
}

export async function evaluateNews(text: string): Promise<FilterResult> {
  const started = Date.now()
  const l1 = l1Classify(text)
  const result = l1 ?? (await l2Classify(text))
  return { ...result, elapsed_ms: Date.now() - started }
}
