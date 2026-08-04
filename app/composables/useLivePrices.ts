import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import type { PriceUpdate } from '~~/shared/types/trident'
import { useEventStream } from '~/composables/useEventStream'

const prices = reactive(new Map<string, { price: number; change24h: number; ts: number }>())
const connected = ref(false)
let started = false

export function useLivePrices() {
  const stream = useEventStream()
  onMounted(() => {
    if (!import.meta.client || started) return
    started = true
    const remove = stream.onPrice((update: PriceUpdate) => {
      prices.set(update.asset, { price: update.price, change24h: 0, ts: update.ts })
    })
    const socket = new WebSocket(
      'wss://stream.binance.com:9443/stream?streams=btcusdt@ticker/ethusdt@ticker/solusdt@ticker',
    )
    socket.onopen = () => {
      connected.value = true
    }
    socket.onmessage = (message) => {
      try {
        const payload = JSON.parse(message.data) as {
          data?: { s?: string; c?: string; P?: string }
        }
        const ticker = payload.data
        if (!ticker?.s || !ticker.c) return
        const asset = ticker.s.replace('USDT', '')
        prices.set(asset, {
          price: Number(ticker.c),
          change24h: Number(ticker.P ?? 0),
          ts: Date.now(),
        })
      } catch {
        /* malformed ticker is ignored */
      }
    }
    socket.onerror = () => {
      connected.value = false
    }
    onBeforeUnmount(remove)
  })
  return { prices, connected }
}
