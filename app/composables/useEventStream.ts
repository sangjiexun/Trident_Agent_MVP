import { computed, onMounted, reactive } from 'vue'
import type { ApiEvent, PriceUpdate } from '~~/shared/types/trident'

type StreamStatus = 'connecting' | 'connected' | 'disconnected'
const state = reactive({
  status: 'disconnected' as StreamStatus,
  lastError: '',
  reconnectAttempt: 0,
  eventSource: null as EventSource | null,
  started: false,
  decisionListeners: new Set<(event: ApiEvent) => void>(),
  priceListeners: new Set<(update: PriceUpdate) => void>(),
})

function start() {
  if (!import.meta.client || state.started) return
  state.started = true
  state.status = 'connecting'
  const source = new EventSource('/api/events/stream')
  state.eventSource = source
  source.onopen = () => {
    state.status = 'connected'
    state.reconnectAttempt = 0
  }
  source.onmessage = (message) => {
    try {
      const payload = JSON.parse(message.data) as ApiEvent | PriceUpdate
      if (
        payload &&
        typeof payload === 'object' &&
        'type' in payload &&
        payload.type === 'price_update'
      ) {
        state.priceListeners.forEach((listener) => listener(payload))
      } else if (payload && typeof payload === 'object' && 'id' in payload) {
        state.decisionListeners.forEach((listener) => listener(payload))
      }
    } catch {
      state.lastError = 'Invalid stream payload'
    }
  }
  source.onerror = () => {
    state.status = 'disconnected'
    state.reconnectAttempt++
    source.close()
    state.eventSource = null
    state.started = false
    window.setTimeout(start, Math.min(30_000, 1000 * 2 ** Math.min(state.reconnectAttempt, 5)))
  }
}

export function useEventStream() {
  onMounted(start)
  return {
    status: computed(() => state.status),
    reconnectAttempt: computed(() => state.reconnectAttempt),
    lastError: computed(() => state.lastError),
    onDecision(listener: (event: ApiEvent) => void) {
      state.decisionListeners.add(listener)
      return () => state.decisionListeners.delete(listener)
    },
    onPrice(listener: (update: PriceUpdate) => void) {
      state.priceListeners.add(listener)
      return () => state.priceListeners.delete(listener)
    },
  }
}
