<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useFetch, useState } from '#imports'
import type { MarketCategory, TradingSignal } from '~~/shared/types/trident'

const activeMarket = useState<MarketCategory | 'ALL'>('active-market', () => 'ALL')
const action = ref('ALL')
const settled = ref('-1')
const limit = ref('50')
const asset = ref('ALL')
const query = computed(() => {
  const params = new URLSearchParams({
    limit: limit.value,
    settled: settled.value,
    market: activeMarket.value,
  })

  if (asset.value !== 'ALL') {
    params.set('asset', asset.value)
  }
  if (action.value !== 'ALL') {
    params.set('action', action.value)
  }

  return `/api/trading/signals?${params.toString()}`
})
const { data, pending, refresh } = await useFetch<TradingSignal[]>(query, {
  default: () => [],
})
watch([action, settled, limit, asset, activeMarket], () => void refresh())
</script>

<template>
  <div class="space-y-5">
    <div>
      <p class="text-xs uppercase tracking-[0.2em] text-primary">Execution ledger</p>
      <h1 class="text-2xl font-semibold">信号台账</h1>
      <p class="text-sm text-muted-foreground">按资产、方向和结算状态筛选，排除 HOLD。</p>
    </div>
    <div class="flex flex-wrap gap-2">
      <UiSelect v-model="asset">
        <UiSelectTrigger class="w-32" aria-label="资产筛选">
          <UiSelectValue placeholder="资产" />
        </UiSelectTrigger>
        <UiSelectContent>
          <UiSelectItem value="ALL"> 全部资产 </UiSelectItem>
          <UiSelectItem
            v-for="item in ['BTC', 'ETH', 'SOL', 'XAU', 'WTI']"
            :key="item"
            :value="item"
          >
            {{ item }}
          </UiSelectItem>
        </UiSelectContent>
      </UiSelect>
      <UiSelect v-model="action">
        <UiSelectTrigger class="w-32" aria-label="方向筛选">
          <UiSelectValue placeholder="方向" />
        </UiSelectTrigger>
        <UiSelectContent>
          <UiSelectItem value="ALL"> 全部方向 </UiSelectItem>
          <UiSelectItem value="BUY"> BUY </UiSelectItem>
          <UiSelectItem value="SELL"> SELL </UiSelectItem>
        </UiSelectContent>
      </UiSelect>
      <UiSelect v-model="settled">
        <UiSelectTrigger class="w-32" aria-label="结算状态筛选">
          <UiSelectValue placeholder="结算状态" />
        </UiSelectTrigger>
        <UiSelectContent>
          <UiSelectItem value="-1"> 全部状态 </UiSelectItem>
          <UiSelectItem value="0"> 未结算 </UiSelectItem>
          <UiSelectItem value="1"> 已结算 </UiSelectItem>
        </UiSelectContent>
      </UiSelect>
      <UiSelect v-model="limit">
        <UiSelectTrigger class="w-28" aria-label="每页数量">
          <UiSelectValue placeholder="数量" />
        </UiSelectTrigger>
        <UiSelectContent>
          <UiSelectItem value="20"> 20 条 </UiSelectItem>
          <UiSelectItem value="50"> 50 条 </UiSelectItem>
          <UiSelectItem value="200"> 200 条 </UiSelectItem>
        </UiSelectContent>
      </UiSelect>
    </div>
    <UiSkeleton v-if="pending" class="h-96 rounded-lg" />
    <SignalTable v-else :signals="data || []" :active-market="activeMarket" />
  </div>
</template>
