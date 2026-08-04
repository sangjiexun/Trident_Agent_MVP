import { describe, expect, it } from 'vitest'
import {
  calculateMetrics,
  formatPrice,
  impactThreshold,
  roundMetrics,
  sentimentStats,
  tradingPair,
  verdict,
} from '../shared/lib/signalMath'

describe('signal math', () => {
  it('computes BUY excursion and pnl', () => {
    const metrics = calculateMetrics('BUY', 100, 105, 98, 103, 1000, 1600, 1200)
    expect(roundMetrics(metrics)).toEqual({ mfePct: 5, maePct: 2, pnlPct: 3, mfeTimeMins: 10 })
  })

  it('computes SELL excursion and pnl', () => {
    const metrics = calculateMetrics('SELL', 100, 102, 95, 97, 1000, 1300, 1600)
    expect(roundMetrics(metrics)).toEqual({ mfePct: 5, maePct: -2, pnlPct: 3, mfeTimeMins: 10 })
  })

  it('returns WIN, LOSS, and HOLD branches', () => {
    expect(verdict(2, 0.5, 45, 2)).toBe('WIN')
    expect(verdict(0.5, 2, 10, 2)).toBe('LOSS')
    expect(verdict(1, 1, 10, 2)).toBe('HOLD')
  })

  it('keeps boundary ties and slow moves as HOLD', () => {
    expect(verdict(2, 2, 10, 2)).toBe('HOLD')
    expect(verdict(2.1, 0.1, 45.1, 2)).toBe('HOLD')
  })

  it('handles thresholds, formatting, and derived UI math', () => {
    expect(impactThreshold('XAU')).toBe(1)
    expect(impactThreshold('UNKNOWN')).toBe(1)
    expect(formatPrice(0.1234)).toBe('0.1234')
    expect(formatPrice(1234.5)).toBe('1,234.50')
    expect(tradingPair('BTC', 'CRYPTO')).toBe('BTC/USDT')
    expect(tradingPair('', 'GOLD')).toBe('XAU/USD')
    expect(sentimentStats([0.3, -0.1], ['BUY', 'SELL']).description).toBe('neutral')
  })
})
