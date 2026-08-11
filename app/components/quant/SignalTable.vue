<script setup lang="ts">
import { computed } from 'vue'
import type { MarketCategory, TradingSignal } from '~~/shared/types/trident'

const props = defineProps<{ signals: TradingSignal[]; activeMarket: MarketCategory | 'ALL' }>()
const filtered = computed(() =>
  props.signals.filter(
    (signal) =>
      signal.action !== 'HOLD' &&
      (props.activeMarket === 'ALL' || signal.market_category === props.activeMarket),
  ),
)
const parents = computed(() => filtered.value.filter((signal) => signal.parent_id == null))
const children = (parentId: number) =>
  filtered.value.filter((signal) => signal.parent_id === parentId)
</script>

<template>
  <UiCard class="border-border/70 bg-panel/70">
    <UiCardHeader
      ><UiCardTitle>信号台账</UiCardTitle
      ><UiCardDescription>服务端过滤，排除 HOLD；父信号优先展示</UiCardDescription></UiCardHeader
    ><UiCardContent>
      <div class="overflow-x-auto">
        <div class="min-w-[680px]">
          <div
            class="grid grid-cols-[1fr_auto_auto_auto] gap-3 border-b border-border px-3 pb-2 text-[10px] uppercase tracking-wider text-muted-foreground"
          >
            <span>交易对 / 推导</span><span>方向</span><span>Entry</span><span>Score</span>
          </div>
          <div v-if="!parents.length" class="py-16 text-center text-sm text-muted-foreground">
            暂无未结算信号
          </div>
          <div v-for="signal in parents" :key="signal.id">
            <UiCollapsible v-if="children(signal.id).length">
              <UiCollapsibleTrigger class="w-full text-left">
                <SignalRow :signal="signal" /> </UiCollapsibleTrigger
              ><UiCollapsibleContent class="pl-6">
                <SignalRow v-for="child in children(signal.id)" :key="child.id" :signal="child" />
              </UiCollapsibleContent> </UiCollapsible
            ><SignalRow v-else :signal="signal" />
          </div>
        </div>
      </div>
    </UiCardContent>
  </UiCard>
</template>
