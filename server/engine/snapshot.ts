import type { MarketSnapshot, MarketAssetSnapshot } from '../../shared/types/trident'

function emptyStats() {
  return { price_7d_ago: 0, return_7d_pct: 0, return_7d_str: 'N/A', atr_pct: 0, atr_value: 0, atr_str: 'N/A', trend: 'Unknown', trend_strength: 'none', n_up_days: 0, n_down_days: 0, highest_7d: 0, lowest_7d: 0, range_7d_pct: 0 }
}

function unavailable(symbol: string, reason: string): MarketAssetSnapshot {
  return { symbol, price: 0, price_str: 'N/A', change_24h_pct: 0, change_24h_str: 'N/A', funding_rate_pct: 0, funding_rate_str: 'N/A', status: 'unavailable', status_note: reason, stats_7d: emptyStats() }
}

function trend(returnPct: number, up: number, down: number): { trend: string; strength: string } {
  if (up >= 5 && returnPct > 0) return { trend: 'Strong Bull', strength: 'high' }
  if (down >= 5 && returnPct < 0) return { trend: 'Strong Bear', strength: 'high' }
  if (returnPct > 3) return { trend: 'Bull', strength: 'medium' }
  if (returnPct < -3) return { trend: 'Bear', strength: 'medium' }
  if (Math.abs(returnPct) < 1) return { trend: 'Ranging', strength: 'low' }
  return returnPct > 0 ? { trend: 'Mild Bull', strength: 'low' } : { trend: 'Mild Bear', strength: 'low' }
}

export function buildSnapshotSummary(assets: Record<'BTC' | 'XAU', MarketAssetSnapshot>, status: MarketSnapshot['status']): string {
  if (status === 'down') return 'Market data unavailable - do not inject into LLM context'
  const lines = ['=== MARKET SNAPSHOT ===']
  for (const key of ['BTC', 'XAU'] as const) {
    const asset = assets[key]
    if (asset.status === 'unavailable') {
      lines.push(`${key}: unavailable`)
      continue
    }
    const stats = asset.stats_7d
    lines.push(`${key} $${asset.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} | 24h ${asset.change_24h_str} | 7d ${stats.return_7d_str} | funding ${asset.funding_rate_str}`)
    lines.push(`  Trend: ${stats.trend} (strength=${stats.trend_strength}, up=${stats.n_up_days}/down=${stats.n_down_days}) | ATR(7d)=${stats.atr_str} | 7d range: ${stats.lowest_7d.toLocaleString()}-${stats.highest_7d.toLocaleString()}`)
  }
  lines.push('=== MACRO ===')
  lines.push('DXY: N/A | US10Y: N/A | Oil: N/A | VIX: N/A')
  lines.push('(DXY/US10Y/Oil/VIX unavailable - Binance only)')
  lines.push(`Status: ${status}`)
  return lines.join('\n')
}

export async function getMarketSnapshot(): Promise<MarketSnapshot> {
  const assets = {
    BTC: unavailable('BTC/USDT', 'ccxt unavailable'),
    XAU: unavailable('XAU/USDT', 'ccxt unavailable'),
  } as Record<'BTC' | 'XAU', MarketAssetSnapshot>
  const macro = Object.fromEntries(['dxy', 'us10y', 'oil', 'vix'].map(key => [key, { value: 0, change_24h_str: 'N/A', status: 'unavailable', note: 'Unavailable' }]))
  const status = 'down'
  return { timestamp: new Date().toISOString(), epoch_ms: Date.now(), assets, macro, summary: buildSnapshotSummary(assets, status), status }
}
