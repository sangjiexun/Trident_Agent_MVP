import WebSocket from 'ws'
import { ingestNews } from './pipeline'
import { extractText } from '../utils'

export const FINANCIAL_JUICE_URL = 'wss://rt.financialjuice.com/connection/websocket'
let warnedMissingCookie = false

export interface FinancialJuiceBootstrap {
  token: string
  cookies: string
}

export async function bootstrapFinancialJuice(): Promise<FinancialJuiceBootstrap> {
  const response = await fetch('https://www.financialjuice.com/', {
    headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html,application/xhtml+xml' },
    signal: AbortSignal.timeout(15_000),
  })
  const html = await response.text()
  const cookies =
    response.headers
      .getSetCookie?.()
      .map((cookie) => cookie.split(';', 1)[0])
      .join('; ') ??
    response.headers
      .get('set-cookie')
      ?.split(',')
      .map((cookie) => cookie.split(';', 1)[0])
      .join('; ') ??
    ''
  const token =
    html.match(/(?:centrifugoToken|centrifugeToken)\s*[:=]\s*['"]([^'"]+)['"]/)?.[1] ?? ''
  return { token, cookies }
}

export function parseFinancialJuicePayload(payload: unknown): string[] {
  const values: unknown[] = []
  if (payload && typeof payload === 'object') {
    const record = payload as Record<string, unknown>
    for (const key of ['push.pub', 'push.data', 'result.data', 'result']) {
      if (key in record) values.push(record[key])
    }
    if ('push' in record) values.push(record.push)
    if ('data' in record) values.push(record.data)
    if ('result' in record) values.push(record.result)
  }
  return (values.length ? values : [payload]).flatMap(extractText)
}

export async function financialJuiceIngest(signal?: AbortSignal): Promise<void> {
  while (!signal?.aborted) {
    try {
      const bootstrap = await bootstrapFinancialJuice().catch(() => ({ token: '', cookies: '' }))
      const configuredCookie = process.env.FJ_COOKIE?.trim() ?? ''
      const cookies = [bootstrap.cookies, configuredCookie].filter(Boolean).join('; ')
      if (!configuredCookie && !warnedMissingCookie) {
        warnedMissingCookie = true
        console.warn('[INGEST:FJ] FJ_COOKIE is empty; using homepage cookies only')
      }
      const ws = new WebSocket(FINANCIAL_JUICE_URL, {
        origin: 'https://www.financialjuice.com',
        headers: {
          'User-Agent': 'Mozilla/5.0',
          ...(cookies ? { Cookie: cookies } : {}),
        },
      })
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error('FinancialJuice connect timeout')),
          15_000,
        )
        ws.once('open', () => {
          clearTimeout(timeout)
          ws.send(JSON.stringify({ id: 1, connect: { token: bootstrap.token } }))
          ws.send(JSON.stringify({ id: 2, subscribe: { channel: 'feed:all' } }))
          ws.send(JSON.stringify({ id: 3, subscribe: { channel: 'feed:lite' } }))
          resolve()
        })
        ws.once('error', (error) => {
          clearTimeout(timeout)
          reject(error)
        })
      })
      await new Promise<void>((resolve) => {
        const onAbort = () => {
          ws.close()
          resolve()
        }
        ws.on('message', (data) => {
          const raw = String(data)
          if (raw === '{}') return void ws.send('{}')
          try {
            const payload = JSON.parse(raw) as unknown
            if (payload && typeof payload === 'object' && 'ping' in payload) {
              return void ws.send(JSON.stringify({ pong: (payload as { ping: unknown }).ping }))
            }
            for (const text of parseFinancialJuicePayload(payload)) {
              void ingestNews({ text, source: 'FinancialJuice' })
            }
          } catch {
            /* malformed upstream frame */
          }
        })
        ws.once('close', () => resolve())
        signal?.addEventListener('abort', onAbort, { once: true })
        ws.once('close', () => signal?.removeEventListener('abort', onAbort))
      })
    } catch (error) {
      console.warn('[INGEST:FJ] reconnecting', error)
    }
    await new Promise((resolve) => setTimeout(resolve, 5000))
  }
}
