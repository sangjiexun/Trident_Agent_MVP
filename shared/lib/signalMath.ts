import { DEFAULT_IMPACT_THRESHOLD, IMPACT_THRESHOLD, WIN_MFE_TIME_MINUTES } from './constants'
import type { SignalAction } from '../types/trident'

export interface ExcursionMetrics {
  mfePct: number
  maePct: number
  mfeTimeMins: number
  pnlPct: number
}

export function calculateMetrics(
  action: SignalAction,
  entry: number,
  max: number | null,
  min: number | null,
  exit: number | null,
  entryUnix: number,
  maxTime: number,
  minTime: number,
): ExcursionMetrics {
  if (!(entry > 0)) return { mfePct: 0, maePct: 0, mfeTimeMins: 0, pnlPct: 0 }
  const safeMax = max && max > 0 ? max : entry
  const safeMin = min && min > 0 ? min : entry
  if (action === 'BUY') {
    return {
      mfePct: ((safeMax - entry) / entry) * 100,
      maePct: ((entry - safeMin) / entry) * 100,
      mfeTimeMins: maxTime > 0 ? (maxTime - entryUnix) / 60 : 0,
      pnlPct: exit == null ? 0 : ((exit - entry) / entry) * 100,
    }
  }
  if (action === 'SELL') {
    return {
      mfePct: ((entry - safeMin) / entry) * 100,
      maePct: ((entry - safeMax) / entry) * 100,
      mfeTimeMins: minTime > 0 ? (minTime - entryUnix) / 60 : 0,
      pnlPct: exit == null ? 0 : ((entry - exit) / entry) * 100,
    }
  }
  return { mfePct: 0, maePct: 0, mfeTimeMins: 0, pnlPct: 0 }
}

export function impactThreshold(asset: string): number {
  return IMPACT_THRESHOLD[asset.toUpperCase()] ?? DEFAULT_IMPACT_THRESHOLD
}

export function verdict(
  mfePct: number,
  maePct: number,
  mfeTimeMins: number,
  threshold: number,
): 'WIN' | 'LOSS' | 'HOLD' {
  if (mfePct < threshold && maePct < threshold) return 'HOLD'
  if (mfePct >= threshold && mfeTimeMins <= WIN_MFE_TIME_MINUTES && mfePct > maePct) return 'WIN'
  if (maePct >= threshold && maePct > mfePct) return 'LOSS'
  return 'HOLD'
}

export function roundMetrics(metrics: ExcursionMetrics) {
  return {
    mfePct: Number(metrics.mfePct.toFixed(4)),
    maePct: Number(metrics.maePct.toFixed(4)),
    pnlPct: Number(metrics.pnlPct.toFixed(4)),
    mfeTimeMins: Number(metrics.mfeTimeMins.toFixed(1)),
  }
}

export function sentimentStats(scores: readonly number[], actions: readonly SignalAction[]) {
  const total = scores.length
  const average = total ? scores.reduce((sum, score) => sum + score, 0) / total : 0
  const buyRatio = total ? actions.filter((action) => action === 'BUY').length / total : 0
  return {
    average,
    buyRatio,
    color: average >= 0.2 ? 'long' : average <= -0.2 ? 'short' : 'primary',
    description:
      average >= 0.25 ? 'strong-positive' : average <= -0.25 ? 'strong-negative' : 'neutral',
  } as const
}

export function formatPrice(price: number): string {
  return price < 1
    ? price.toFixed(4)
    : price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function tradingPair(asset: string, category: string): string {
  return category === 'GOLD' || category === 'OIL'
    ? `${asset || (category === 'GOLD' ? 'XAU' : 'WTI')}/USD`
    : `${asset}/USDT`
}
