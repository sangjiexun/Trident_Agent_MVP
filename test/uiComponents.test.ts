// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import SignalBadge from '../app/components/quant/SignalBadge.vue'
import StatCards from '../app/components/quant/StatCards.vue'
import SignalTable from '../app/components/quant/SignalTable.vue'
import PriceTicker from '../app/components/quant/PriceTicker.vue'
import CopilotChat from '../app/components/quant/CopilotChat.vue'
import SignalRow from '../app/components/quant/SignalRow.vue'
import type { ApiEvent, TradingSignal } from '../shared/types/trident'

const stubs = {
  SignalRow,
  SignalBadge: { template: '<span><slot /></span>' },
  UiCard: { template: '<div><slot /></div>' },
  UiCardHeader: { template: '<div><slot /></div>' },
  UiCardContent: { template: '<div><slot /></div>' },
  UiCardTitle: { template: '<div><slot /></div>' },
  UiCardDescription: { template: '<div><slot /></div>' },
  UiCollapsible: { template: '<div><slot /></div>' },
  UiCollapsibleTrigger: { template: '<button><slot /></button>' },
  UiCollapsibleContent: { template: '<div><slot /></div>' },
  UiTextarea: {
    props: { modelValue: { type: String, default: '' } },
    emits: ['update:modelValue'],
    template:
      '<textarea :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
  },
  UiButton: { template: '<button><slot /></button>' },
}

function event(overrides: Partial<ApiEvent> = {}): ApiEvent {
  return {
    id: 1,
    timestamp: '',
    ai_time: '',
    source: '',
    news_text: 'news',
    action: 'BUY',
    score: 0.3,
    reason: '',
    market_category: 'CRYPTO',
    target_asset: 'BTC',
    parent_id: null,
    child_count: 0,
    reasoning_path: '',
    vip_tag: '',
    entry_price: 100,
    exit_price: null,
    max_price: null,
    min_price: null,
    max_price_time: 0,
    min_price_time: 0,
    entry_time: '',
    is_correct: '',
    settled: 0,
    doubao_action: 'HOLD',
    doubao_reasoning: '',
    deepseek_action: '',
    deepseek_reasoning: '',
    gemini_action: '',
    gemini_reasoning: '',
    grok_action: '',
    grok_reasoning: '',
    chatgpt_action: '',
    chatgpt_reasoning: '',
    prediction_type: '',
    event_phase: '',
    market_confirmation: '',
    expected_horizon: '',
    invalidation_condition: '',
    decision_context: '{}',
    mfe_pct: null,
    mae_pct: null,
    forward_pnl: null,
    mfe_time_mins: null,
    cluster_size: 1,
    ...overrides,
  }
}

function signal(overrides: Partial<TradingSignal> = {}): TradingSignal {
  return {
    id: 1,
    parent_id: null,
    child_count: 0,
    news_time: '',
    asset: 'BTC',
    action: 'BUY',
    score: 0.4,
    reasoning: 'reason',
    reasoning_path: '',
    market_category: 'CRYPTO',
    event_strength: 'high',
    direct_catalyst: 1,
    prediction_type: 'continuation',
    market_confirmation: 'confirmed',
    entry_price: 100,
    exit_price: null,
    is_correct: '',
    settled: 0,
    created_at: '',
    ...overrides,
  }
}

describe('quant UI components', () => {
  it('maps SignalBadge colors for BUY, SELL and VIP tags', () => {
    expect(mount(SignalBadge, { props: { action: 'BUY', vipTag: '[VIP:FED]' } }).html()).toContain(
      'text-long',
    )
    expect(
      mount(SignalBadge, { props: { action: 'SELL', vipTag: '[VIP:MUSK]' } }).html(),
    ).toContain('text-short')
    expect(
      mount(SignalBadge, { props: { action: 'HOLD', vipTag: '[VIP:OTHER]' } }).html(),
    ).toContain('text-hold')
  })

  it('renders StatCards threshold branches', () => {
    const wrapper = mount(StatCards, {
      props: { events: [event({ score: 0.3 }), event({ id: 2, score: 0.2 })], activeMarket: 'ALL' },
      global: { stubs },
    })
    expect(wrapper.text()).toContain('strong-positive')
    expect(wrapper.text()).toContain('100.0%')
  })

  it('filters SignalTable HOLD rows and groups children under parents', () => {
    const wrapper = mount(SignalTable, {
      props: {
        signals: [
          signal({ reasoning: 'parent-reason' }),
          signal({ id: 2, parent_id: 1, reasoning: 'child-reason' }),
          signal({ id: 3, action: 'HOLD', reasoning: 'hold-only' }),
        ],
        activeMarket: 'ALL',
      },
      global: { stubs },
    })
    expect(wrapper.text()).toContain('parent-reason')
    expect(wrapper.text()).toContain('child-reason')
    expect(wrapper.text()).not.toContain('hold-only')
  })

  it('formats PriceTicker values', () => {
    const wrapper = mount(PriceTicker, {
      props: {
        prices: { BTC: { price: 1234.5, change24h: 2 }, XAU: { price: 0.123456, change24h: -1 } },
        activeMarket: 'ALL',
      },
    })
    expect(wrapper.text()).toContain('1,234.50')
    expect(wrapper.text()).toContain('0.1235')
  })

  it('handles Copilot Enter and Shift+Enter', async () => {
    vi.stubGlobal(
      '$fetch',
      vi
        .fn()
        .mockResolvedValue({ reply: '| A |\\n| --- |\\n| safe |', sql: '', rows: [], error: '' }),
    )
    const wrapper = mount(CopilotChat, { global: { stubs } })
    const textarea = wrapper.find('textarea')
    await textarea.setValue('hello')
    await textarea.trigger('keydown', { key: 'Enter', shiftKey: true })
    expect((textarea.element as HTMLTextAreaElement).value).toBe('hello')
    await textarea.trigger('keydown', { key: 'Enter', shiftKey: false })
    await vi.waitFor(() => expect(wrapper.html()).toContain('safe'))
    vi.unstubAllGlobals()
  })
})
