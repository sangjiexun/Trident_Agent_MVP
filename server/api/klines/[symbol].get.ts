import type { Kline } from '../../../shared/types/trident'
import { defineEventHandler, getRouterParam, getQuery } from 'h3'

const SYMBOLS: Record<string, { yahoo: string; base: number }> = {
  BTCUSDT: { yahoo: 'BTC-USD', base: 80000 },
  XAUUSD: { yahoo: 'GC=F', base: 2500 },
  WTIUSD: { yahoo: 'CL=F', base: 70 },
}

function mockKlines(limit: number, base: number, seed: number): Kline[] {
  const now = Math.floor(Date.now() / 3_600_000) * 3_600
  let state = seed
  const result: Kline[] = []
  for (let index = 0; index < limit; index++) {
    state = (state * 9301 + 49297) % 233280
    const noise = (state / 233280 - 0.5) * base * 0.015
    const open = base + noise
    const close = open + noise * 0.3
    result.push({
      time: now - (limit - index) * 3600,
      open: Number(open.toFixed(2)),
      high: Number((Math.max(open, close) + Math.abs(noise) * 0.4).toFixed(2)),
      low: Number((Math.min(open, close) - Math.abs(noise) * 0.4).toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.round(1000 + Math.abs(noise) * 10),
    })
  }
  return result
}

export default defineEventHandler(async (event) => {
  const symbol = (getRouterParam(event, 'symbol') || '').toUpperCase()
  const query = getQuery(event)
  const parsedLimit = Number(query.limit)
  const limit = Math.min(Math.max(Number.isInteger(parsedLimit) ? parsedLimit : 72, 1), 500)
  const config = SYMBOLS[symbol]
  if (!config) return mockKlines(limit, 80000, 1)
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(config.yahoo)}?range=3d&interval=1h`
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`Yahoo ${response.status}`)
    const payload = (await response.json()) as {
      chart?: {
        result?: Array<{
          timestamp?: number[]
          indicators?: { quote?: Array<Record<string, Array<number | null>>> }
        }>
      }
    }
    const chart = payload.chart?.result?.[0]
    const quote = chart?.indicators?.quote?.[0]
    if (!chart?.timestamp || !quote) throw new Error('Yahoo returned no chart')
    const rows = chart.timestamp
      .map((time, index) => ({
        time,
        open: quote.open?.[index],
        high: quote.high?.[index],
        low: quote.low?.[index],
        close: quote.close?.[index],
        volume: quote.volume?.[index],
      }))
      .filter((row) =>
        [row.open, row.high, row.low, row.close, row.volume].every((value) => value != null),
      )
      .map((row) => ({
        time: row.time,
        open: Number(Number(row.open).toFixed(2)),
        high: Number(Number(row.high).toFixed(2)),
        low: Number(Number(row.low).toFixed(2)),
        close: Number(Number(row.close).toFixed(2)),
        volume: Number(row.volume),
      }))
    return rows.slice(-limit)
  } catch {
    return mockKlines(limit, config.base, 1)
  }
})
