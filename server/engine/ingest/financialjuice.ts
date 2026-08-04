import WebSocket from 'ws'
import { ingestNews } from './pipeline'
import { extractText } from '../utils'

export const FINANCIAL_JUICE_URL = 'wss://rt.financialjuice.com/connection/websocket'

export async function financialJuiceIngest(signal?: AbortSignal): Promise<void> {
  while (!signal?.aborted) {
    try {
      const ws = new WebSocket(FINANCIAL_JUICE_URL, { origin: 'https://www.financialjuice.com', headers: { 'User-Agent': 'Mozilla/5.0', ...(process.env.FJ_COOKIE ? { Cookie: process.env.FJ_COOKIE } : {}) } })
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('FinancialJuice connect timeout')), 15_000)
        ws.once('open', () => {
          clearTimeout(timeout)
          ws.send(JSON.stringify({ id: 1, connect: { token: '' } }))
          resolve()
        })
        ws.once('error', reject)
      })
      await new Promise<void>(resolve => {
        ws.on('message', data => {
          const raw = String(data)
          if (raw === '{}') return void ws.send('{}')
          try {
            const payload = JSON.parse(raw) as unknown
            for (const text of extractText(payload)) void ingestNews({ text, source: 'FinancialJuice' })
          } catch { /* malformed upstream frame */ }
        })
        ws.once('close', () => resolve())
        signal?.addEventListener('abort', () => {
          ws.close()
          resolve()
        }, { once: true })
      })
    } catch (error) {
      console.warn('[INGEST:FJ] reconnecting', error)
    }
    await new Promise(resolve => setTimeout(resolve, 5000))
  }
}
