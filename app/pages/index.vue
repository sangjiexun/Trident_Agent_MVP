<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useFetch, useState } from '#imports'
import { useEventsStore } from '~/stores/events'
import { useEventStream } from '~/composables/useEventStream'
import { useLivePrices } from '~/composables/useLivePrices'
import type { ApiEvent, MarketCategory } from '~~/shared/types/trident'

const activeMarket = useState<MarketCategory | 'ALL'>('active-market', () => 'ALL')
const { data, pending } = await useFetch<ApiEvent[]>('/api/events', { default: () => [] })
const eventStore = useEventsStore()
const selected = ref<ApiEvent | null>(null)
const sheetOpen = ref(false)
const { prices } = useLivePrices()
const stream = useEventStream()
watch(data, (value) => {
  if (value) {
    eventStore.merge(value)
  }
}, { immediate: true })
onMounted(() => {
  const remove = stream.onDecision(event => eventStore.merge([event]))
  onBeforeUnmount(remove)
})
const events = computed(() => eventStore.events)
const tickerPrices = computed(() => Object.fromEntries([...prices.entries()].map(([key, value]) => [key, value])))
function selectEvent(event: ApiEvent) {
  selected.value = event
  sheetOpen.value = true
}
</script>

<template>
<div class="space-y-4">
  <div class="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
    <div>
      <p class="text-xs uppercase tracking-[0.2em] text-primary">
        Live intelligence desk
      </p><h1 class="text-2xl font-semibold tracking-tight">
        实时交易台
      </h1><p class="text-sm text-muted-foreground">
        事件、信号与市场状态在一个工作面内汇聚。
      </p>
    </div>
    <PriceTicker
      :prices="tickerPrices"
      :active-market="activeMarket"
    />
  </div>
  <div v-if="pending" class="grid grid-cols-2 gap-3 xl:grid-cols-4">
    <UiSkeleton
      v-for="i in 4"
      :key="i"
      class="h-24 rounded-lg"
    />
  </div>
  <StatCards
    v-else
    :events="events"
    :active-market="activeMarket"
  />
  <div class="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(360px,0.8fr)]">
    <EventFeed
      :events="events"
      :active-market="activeMarket"
      @select="selectEvent"
    />
    <div class="space-y-4">
      <TradingViewChart
        :symbol="activeMarket === 'GOLD'
          ? 'OANDA:XAUUSD'
          : activeMarket === 'OIL'
            ? 'OANDA:WTICOUSD'
            : 'BINANCE:BTCUSDT'"
      />
      <UiCard class="border-border/70 bg-panel/70">
        <UiCardHeader>
          <UiCardTitle class="text-base">
            工作面提示
          </UiCardTitle>
        </UiCardHeader>
        <UiCardContent class="text-sm leading-6 text-muted-foreground">
          点击事件打开推导链、共识与前向验证。更完整的父子信号台账位于信号台账页面。
        </UiCardContent>
      </UiCard>
    </div>
  </div>
  <EventDetailSheet v-model:open="sheetOpen" :event="selected" />
</div>
</template>
