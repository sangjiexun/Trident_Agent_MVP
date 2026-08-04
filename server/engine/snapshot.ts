import ccxt, { type Exchange, type Ticker } from 'ccxt'
import type { MarketSnapshot, MarketAssetSnapshot } from '../../shared/types/trident'

type Candle = [number, number, number, number, number, number]
type Stats = MarketAssetSnapshot['stats_7d']
const symbols = [
  ['BTC/USDT', 'BTC'],
  ['XAU/USDT', 'XAU'],
] as const
let cached: { at: number; value: MarketSnapshot } | undefined
let exchange: Exchange | undefined

function emptyStats(): Stats {
  return {
    price_7d_ago: 0,
    return_7d_pct: 0,
    return_7d_str: 'N/A',
    atr_pct: 0,
    atr_value: 0,
    atr_str: 'N/A',
    trend: 'Unknown',
    trend_strength: 'none',
    n_up_days: 0,
    n_down_days: 0,
    highest_7d: 0,
    lowest_7d: 0,
    range_7d_pct: 0,
  }
}

export function compute7dStats(candles: Candle[]): Stats {
  if (candles.length < 2) return emptyStats()
  const closes = candles.map((c) => c[4]),
    highs = candles.map((c) => c[2]),
    lows = candles.map((c) => c[3])
  const prior = closes[0]!,
    current = closes.at(-1)!
  if (prior <= 0 || current <= 0) return emptyStats()
  const ret = ((current - prior) / prior) * 100
  const trs = candles
    .slice(1)
    .map((c, i) => Math.max(c[2] - c[3], Math.abs(c[2] - closes[i]!), Math.abs(c[3] - closes[i]!)))
  const atr = trs.reduce((a, b) => a + b, 0) / trs.length
  const up = closes.slice(1).filter((c, i) => c > closes[i]!).length
  const down = closes.slice(1).filter((c, i) => c < closes[i]!).length
  const [trend, strength] =
    up >= 5 && ret > 0
      ? ['Strong Bull', 'high']
      : down >= 5 && ret < 0
        ? ['Strong Bear', 'high']
        : ret > 3
          ? ['Bull', 'medium']
          : ret < -3
            ? ['Bear', 'medium']
            : Math.abs(ret) < 1
              ? ['Ranging', 'low']
              : ret > 0
                ? ['Mild Bull', 'low']
                : ['Mild Bear', 'low']
  return {
    price_7d_ago: Number(prior.toFixed(4)),
    return_7d_pct: Number(ret.toFixed(2)),
    return_7d_str: `${ret >= 0 ? '+' : ''}${ret.toFixed(2)}%`,
    atr_pct: Number(((atr / current) * 100).toFixed(3)),
    atr_value: Number(atr.toFixed(4)),
    atr_str: `${((atr / current) * 100).toFixed(3)}%`,
    trend,
    trend_strength: strength,
    n_up_days: up,
    n_down_days: down,
    highest_7d: Number(Math.max(...highs).toFixed(4)),
    lowest_7d: Number(Math.min(...lows).toFixed(4)),
    range_7d_pct: Number((((Math.max(...highs) - Math.min(...lows)) / current) * 100).toFixed(2)),
  }
}

export function buildSnapshotSummary(
  assets: Record<'BTC' | 'XAU', MarketAssetSnapshot>,
  macro: MarketSnapshot['macro'],
  status: MarketSnapshot['status'],
): string {
  if (status === 'down') {
    return '⚠️ 市场数据不可用 — 所有标的拉取失败。LLM 请仅基于新闻文本做方向性判断。'
  }
  const lines = ['── 市场快照 ──']
  for (const id of ['BTC', 'XAU'] as const) {
    const asset = assets[id]
    if (asset.status === 'unavailable') {
      lines.push(`${id}: 数据不可用`)
      continue
    }
    const stats = asset.stats_7d
    lines.push(
      `${id} $${asset.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | 24h ${asset.change_24h_str} | 7d ${stats.return_7d_str} | 资金费率 ${asset.funding_rate_str}`,
    )
    lines.push(
      `  趋势: ${stats.trend} (强度=${stats.trend_strength}, 连涨${stats.n_up_days}/连跌${stats.n_down_days}天) | ATR(7d)=${stats.atr_str} | 7d区间: ${stats.lowest_7d.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}–${stats.highest_7d.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
    )
  }
  lines.push('── 宏观指标 ──')
  lines.push(
    (
      [
        ['dxy', 'DXY'],
        ['us10y', 'US10Y'],
        ['oil', 'Oil'],
        ['vix', 'VIX'],
      ] as const
    )
      .map(([key, label]) =>
        macro[key]?.status === 'unavailable'
          ? `${label}: N/A`
          : `${label}: $${macro[key]?.value.toFixed(2)} (${macro[key]?.change_24h_str})`,
      )
      .join(' | '),
  )
  lines.push('(DXY/US10Y/Oil/VIX 需接入外部宏观数据源 — 当前不可用)', `数据状态: ${status}`)
  return lines.join('\n')
}

function unavailable(symbol: string, note: string): MarketAssetSnapshot {
  return {
    symbol,
    price: 0,
    price_str: '获取失败',
    change_24h_pct: 0,
    change_24h_str: 'N/A',
    funding_rate_pct: 0,
    funding_rate_str: 'N/A',
    status: 'unavailable',
    status_note: note,
    stats_7d: emptyStats(),
  }
}
function getExchange(): Exchange {
  if (!exchange) {
    const proxy = process.env.HTTPS_PROXY || process.env.HTTP_PROXY
    exchange = new ccxt.binance({
      options: { defaultType: 'future' },
      timeout: 8000,
      ...(proxy ? { proxy } : {}),
    })
  }
  return exchange
}
async function retry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    return fn()
  }
}
async function fetchAsset(
  ex: Exchange,
  symbol: string,
  id: 'BTC' | 'XAU',
): Promise<MarketAssetSnapshot> {
  try {
    const ticker = (await retry(() => ex.fetchTicker(symbol, { timeout: 8000 }))) as Ticker
    const price = Number(ticker.last ?? ticker.close ?? ticker.info?.lastPrice ?? 0)
    if (!price) return unavailable(symbol, '网络请求失败')
    let candles: Candle[] = []
    let source_tf = '1d'
    try {
      candles = (await retry(() =>
        ex.fetchOHLCV(symbol, '1d', undefined, 8, { timeout: 15000 }),
      )) as Candle[]
      if (candles.length < 2) throw new Error('insufficient daily candles')
    } catch {
      source_tf = '4h(降级)'
      candles = (await retry(() =>
        ex.fetchOHLCV(symbol, '4h', undefined, 42, { timeout: 15000 }),
      )) as Candle[]
    }
    const funding =
      id === 'XAU' ? undefined : await ex.fetchFundingRate(symbol).catch(() => undefined)
    const change = Number(ticker.percentage ?? 0),
      fundingPct = funding?.fundingRate == null ? 0 : Number(funding.fundingRate) * 100
    const stats = candles.length >= 2 ? { ...compute7dStats(candles), source_tf } : emptyStats()
    return {
      symbol,
      price: Number(price.toFixed(4)),
      price_str: price.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      change_24h_pct: Number(change.toFixed(2)),
      change_24h_str: `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`,
      funding_rate_pct: Number(fundingPct.toFixed(4)),
      funding_rate_str: funding
        ? `${fundingPct >= 0 ? '+' : ''}${fundingPct.toFixed(4)}%`
        : id === 'XAU'
          ? 'N/A (现货)'
          : 'N/A',
      status: 'ok',
      stats_7d: stats,
    }
  } catch (error) {
    return unavailable(symbol, error instanceof Error ? error.message : '网络请求失败')
  }
}
export async function getMarketSnapshot(): Promise<MarketSnapshot> {
  if (cached && Date.now() - cached.at < 300_000) return cached.value
  const result = await Promise.all(
    symbols.map(([symbol, id]) => fetchAsset(getExchange(), symbol, id)),
  )
  const assets = { BTC: result[0]!, XAU: result[1]! }
  const ok = result.filter((item) => item.status === 'ok').length
  const status: MarketSnapshot['status'] = ok === 2 ? 'ok' : ok === 0 ? 'down' : 'partial'
  const macro = Object.fromEntries(
    (['dxy', 'us10y', 'oil', 'vix'] as const).map((key) => [
      key,
      { value: 0, change_24h_str: 'N/A', status: 'unavailable', note: 'Binance 不支持该宏观指标' },
    ]),
  ) as MarketSnapshot['macro']
  const value = {
    timestamp: new Date().toISOString(),
    epoch_ms: Date.now(),
    assets,
    macro,
    summary: buildSnapshotSummary(assets, macro, status),
    status,
  }
  cached = { at: Date.now(), value }
  return value
}
export function resetSnapshotCache(): void {
  cached = undefined
}
