import { eventBus } from '../utils/eventBus'

async function fetchJson(url: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(5_000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

async function fetchSina(symbol: string, range: [number, number]): Promise<number | null> {
  try {
    const response = await fetch(`https://hq.sinajs.cn/list=${symbol}`, {
      headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://finance.sina.com.cn/' },
      signal: AbortSignal.timeout(5_000),
    })
    const bytes = new Uint8Array(await response.arrayBuffer())
    const text = new TextDecoder('gbk').decode(bytes)
    const value = Number(text.split('="')[1]?.split(',')[0])
    return value > range[0] && value < range[1] ? value : null
  } catch {
    return null
  }
}

async function fetchEastmoney(secid: string, range: [number, number]): Promise<number | null> {
  try {
    const body = (await fetchJson(
      `https://push2.eastmoney.com/api/qt/stock/get?secid=${secid}&fields=f43`,
    )) as { data?: { f43?: number } }
    const value = Number(body.data?.f43 || 0) / 100
    return value > range[0] && value < range[1] ? value : null
  } catch {
    return null
  }
}

export async function getCurrentPrice(asset: string): Promise<number | null> {
  const normalized = asset.toUpperCase()
  let price: number | null = null
  if (normalized === 'BTC' || normalized === 'BTCUSDT') {
    try {
      const body = (await fetchJson(
        'https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT',
      )) as { price?: string }
      price = Number(body.price || 0) || null
    } catch {
      /* fallback unavailable */
    }
  } else if (normalized === 'XAU' || normalized === 'GOLD' || normalized === 'XAUUSD') {
    price =
      (await fetchSina('hf_XAU', [500, 10_000])) ??
      (await fetchEastmoney('113.USDXAU', [500, 10_000]))
  } else if (normalized === 'WTI' || normalized === 'OIL' || normalized === 'WTI/USD') {
    price = await fetchSina('hf_CL', [20, 200])
    for (const secid of ['113.CL00Y', '113.CONC', '113.NYMEX_CL']) {
      if (price) break
      price = await fetchEastmoney(secid, [20, 200])
    }
  }
  if (
    price &&
    Number.isFinite(price) &&
    (normalized === 'XAU' ||
      normalized === 'GOLD' ||
      normalized === 'XAUUSD' ||
      normalized === 'WTI' ||
      normalized === 'OIL' ||
      normalized === 'WTI/USD')
  ) {
    eventBus.publishPrice({
      type: 'price_update',
      asset: normalized.startsWith('XAU') ? 'XAU' : 'WTI',
      price,
      ts: Date.now(),
    })
  }
  return price
}
