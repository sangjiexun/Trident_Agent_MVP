import { describe, expect, it } from 'vitest'
import { calculateMetrics, roundMetrics, verdict } from '../shared/lib/signalMath'

describe('forward settlement parity', () => {
  it('returns HOLD when MFE and MAE are equal', () => {
    expect(verdict(2, 2, 10, 2)).toBe('HOLD')
  })

  it('requires MFE to arrive within 45 minutes for a WIN', () => {
    expect(verdict(2, 1, 45, 2)).toBe('WIN')
    expect(verdict(2, 1, 45.1, 2)).toBe('HOLD')
  })

  it('falls back to entry as exit without changing PnL', () => {
    const metrics = roundMetrics(calculateMetrics('BUY', 100, 105, 99, 100, 1_000, 1_600, 1_300))
    expect(metrics.pnlPct).toBe(0)
    expect(metrics.mfePct).toBe(5)
    expect(metrics.maePct).toBe(1)
  })

  it('rounds forward values to Python precision', () => {
    const metrics = roundMetrics(
      calculateMetrics('SELL', 123.4567, 124.4567, 120.1234, 121.9876, 1_000, 1_060, 1_030),
    )
    expect(metrics.mfePct).toBe(Number((((123.4567 - 120.1234) / 123.4567) * 100).toFixed(4)))
    expect(metrics.mfeTimeMins).toBe(0.5)
  })
})
