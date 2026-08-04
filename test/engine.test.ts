import { describe, expect, it } from 'vitest'
import { contentHash, detectVip, isContentJunk } from '../server/engine/utils'
import { l1Classify } from '../server/engine/filter'
import { normalizeDecision, parseDecision } from '../server/engine/ai/parse'

describe('engine helpers', () => {
  it('keeps content hashes stable and sensitive to inputs', () => {
    expect(contentHash('title', 'url', 'body')).toBe(contentHash('title', 'url', 'body'))
    expect(contentHash('title', 'url', 'body')).not.toBe(contentHash('title', 'url', 'other'))
  })

  it('detects VIP tags and junk text', () => {
    expect(detectVip('President Trump speaks')).toMatchObject({ vipTag: '[VIP:TRUMP]' })
    expect(isContentJunk('@account')).toBe(true)
    expect(isContentJunk('Federal Reserve signals a rate decision')).toBe(false)
  })

  it('classifies L1 junk and core before L2', () => {
    expect(l1Classify('airdrop giveaway for everyone')?.verdict).toBe('JUNK')
    expect(l1Classify('FOMC interest rate decision')?.relevance_score).toBe(0.9)
    expect(l1Classify('A completely unclassified sentence about weather')).toBeNull()
  })

  it('normalizes malformed model decisions', () => {
    expect(normalizeDecision({ sentiment_score: 2, suggested_action: 'unknown' })).toMatchObject({
      score: 1,
      action: 'BUY',
    })
    expect(parseDecision('bullish outlook, buy the breakout')).toMatchObject({
      action: 'BUY',
      score: 0.4,
    })
  })
})
