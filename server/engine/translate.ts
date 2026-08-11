const ENGLISH_RE = /^[ -~\s\d\p{P}\p{S}]+$/u

export function isEnglishText(text: string): boolean {
  const value = text.trim()
  if (!value || !ENGLISH_RE.test(value)) return false
  const financialKeywords = [
    'fed',
    'fomc',
    'bitcoin',
    'crypto',
    'gold',
    'oil',
    'rate',
    'inflation',
    'etf',
    'market',
  ]
  return financialKeywords.some((keyword) => value.toLowerCase().includes(keyword))
}

async function callTranslator(
  baseUrl: string,
  apiKey: string,
  model: string,
  text: string,
): Promise<string | null> {
  if (!apiKey) return null
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: 'user',
          content: `Translate to concise Chinese. Output translation only.\n${text}`,
        },
      ],
      max_tokens: 256,
      temperature: 0.1,
    }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) return null
  const body = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> }
  const result = body.choices?.[0]?.message?.content
    ?.replace(/```[\s\S]*?```/g, '')
    .trim()
    .slice(0, 200)
  return result && /[\u3400-\u9fff]/u.test(result) ? result : null
}

export async function translateNews(text: string): Promise<string> {
  if (!isEnglishText(text)) return text
  const candidates = [
    [
      process.env.DOUBAO_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3',
      process.env.DOUBAO_API_KEY || '',
      process.env.DOUBAO_MODEL || '',
    ],
    [
      'https://openrouter.ai/api/v1',
      process.env.OPENROUTER_API_KEY || '',
      'google/gemini-2.5-flash',
    ],
    [
      process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
      process.env.DEEPSEEK_API_KEY || '',
      process.env.DEEPSEEK_MODEL || 'deepseek-chat',
    ],
  ] as const
  for (const [baseUrl, key, model] of candidates) {
    try {
      const result = await callTranslator(baseUrl, key, model, text)
      if (result) return result
    } catch {
      // Try the next configured provider.
    }
  }
  return text.slice(0, 500)
}
