<script setup lang="ts">
import { computed } from 'vue'
import { sentimentStats } from '~~/shared/lib/signalMath'
import type { ApiEvent, MarketCategory } from '~~/shared/types/trident'

const props = defineProps<{ events: ApiEvent[]; activeMarket: MarketCategory | 'ALL' }>()
const filtered = computed(() =>
  props.events.filter(
    (event) => props.activeMarket === 'ALL' || event.market_category === props.activeMarket,
  ),
)
const stats = computed(() =>
  sentimentStats(
    filtered.value.map((event) => event.score),
    filtered.value.map((event) => event.action),
  ),
)
const unsettled = computed(
  () => filtered.value.filter((event) => event.action !== 'HOLD' && !event.settled).length,
)
const latest = computed(() => filtered.value[0]?.ai_time || '暂无决策')
</script>

<template>
  <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
    <UiCard
      v-for="card in [
        { label: '事件总数', value: String(filtered.length), note: '最近 50 条', tone: '' },
        {
          label: 'BUY 占比',
          value: `${(stats.buyRatio * 100).toFixed(1)}%`,
          note: '方向性事件',
          tone: '',
        },
        {
          label: '平均情绪',
          value: stats.average.toFixed(3),
          note: stats.description,
          tone: stats.color,
        },
        { label: '未结算信号', value: String(unsettled), note: `最近决策 ${latest}`, tone: '' },
      ]"
      :key="card.label"
      class="border-border/70 bg-panel/70"
    >
      <UiCardHeader class="p-4 pb-1">
        <UiCardDescription>{{ card.label }}</UiCardDescription
        ><UiCardTitle
          :class="card.tone === 'long' ? 'text-long' : card.tone === 'short' ? 'text-short' : ''"
        >
          {{ card.value }}
        </UiCardTitle>
      </UiCardHeader>
      <UiCardContent class="px-4 pb-4 text-[11px] text-muted-foreground">
        {{ card.note }}
      </UiCardContent>
    </UiCard>
  </div>
</template>
