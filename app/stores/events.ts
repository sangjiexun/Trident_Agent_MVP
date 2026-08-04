import { defineStore } from 'pinia'
import { reactive, ref } from 'vue'
import type { ApiEvent } from '~~/shared/types/trident'

export const useEventsStore = defineStore('events', () => {
  const events = ref<ApiEvent[]>([])
  const entryPrices = reactive<Record<number, number>>({})
  function merge(items: ApiEvent[]) {
    const byId = new Map(events.value.map((event) => [event.id, event]))
    items.forEach((item) => {
      byId.set(item.id, { ...byId.get(item.id), ...item })
      if (item.entry_price != null) entryPrices[item.id] = item.entry_price
    })
    events.value = [...byId.values()].sort((a, b) => b.id - a.id).slice(0, 100)
  }
  function lockEntryPrice(id: number, price: number) {
    if (!(id in entryPrices)) {
      entryPrices[id] = price
    }
  }
  return { events, entryPrices, merge, lockEntryPrice }
})
