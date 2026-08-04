import WebSocket from 'ws'
import { ingestNews } from './pipeline'
import { extractText, looksFinancial } from '../utils'

export async function treeNewsIngest(signal?: AbortSignal): Promise<void> {
  let delay = 5000
  while (!signal?.aborted) {
    try {
      const ws = new WebSocket('wss://news.treeofalpha.com/ws')
      await new Promise<void>((resolve, reject) => {
        ws.once('open', () => {
          delay = 5000
          ws.send(JSON.stringify({ type: 'subscribe' }))
          resolve()
        })
        ws.once('error', reject)
      })
      const heartbeat = setInterval(() => ws.ping(), 30_000)
      await new Promise<void>(resolve => {
        ws.on('message', data => {
          try {
            const texts = extractText(JSON.parse(String(data)))
            const text = texts.sort((a, b) => b.length - a.length)[0]
            if (text && text.length >= 12 && looksFinancial(text)) void ingestNews({ text, source: 'TreeNews' })
          } catch { /* malformed frame */ }
        })
        ws.once('close', () => {
          clearInterval(heartbeat)
          resolve()
        })
        signal?.addEventListener('abort', () => {
          clearInterval(heartbeat)
          ws.close()
          resolve()
        }, { once: true })
      })
    } catch (error) {
      console.warn('[INGEST:TREE] reconnecting', error)
    }
    await new Promise(resolve => setTimeout(resolve, delay))
    delay = Math.min(delay * 2, 60_000)
  }
}
