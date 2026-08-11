import { describe, expect, it } from 'vitest'
import { formatPrice, sentimentStats, tradingPair } from '../shared/lib/signalMath'

describe('P4 UI shared calculations', () => {
  it('formats sub-unit prices with four decimals and normal prices with grouping', () => {
    expect(formatPrice(0.123456)).toBe('0.1235')
    expect(formatPrice(1234.5)).toBe('1,234.50')
  })
  it('uses requested sentiment thresholds', () => {
    expect(sentimentStats([0.3, 0.2], ['BUY', 'BUY']).description).toBe('strong-positive')
    expect(sentimentStats([-0.3, -0.2], ['SELL', 'SELL']).description).toBe('strong-negative')
    expect(sentimentStats([0.1], ['HOLD']).color).toBe('primary')
  })
  it('formats market-specific trading pairs', () => {
    expect(tradingPair('BTC', 'CRYPTO')).toBe('BTC/USDT')
    expect(tradingPair('XAU', 'GOLD')).toBe('XAU/USD')
    expect(tradingPair('WTI', 'OIL')).toBe('WTI/USD')
  })
})
