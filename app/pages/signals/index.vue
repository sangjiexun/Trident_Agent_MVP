<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useFetch, useState } from '#imports'
import type { MarketCategory, TradingSignal } from '~~/shared/types/trident'
const activeMarket = useState<MarketCategory | 'ALL'>('active-market', () => 'ALL')
const action = ref('')
const settled = ref('-1')
const limit = ref(50)
const query = computed(() => `/api/trading/signals?limit=${limit.value}&settled=${settled.value}${action.value ? `&action=${action.value}` : ''}`)
const { data, pending, refresh } = await useFetch<TradingSignal[]>(query, { default: () => [] })
watch([action, settled, limit], () => void refresh())
</script>
<template><div class="space-y-5"><div><p class="text-xs uppercase tracking-[0.2em] text-primary">Execution ledger</p><h1 class="text-2xl font-semibold">信号台账</h1><p class="text-sm text-muted-foreground">父信号优先，服务端过滤，排除 HOLD。</p></div><div class="flex flex-wrap gap-2"><select v-model="action" class="h-9 rounded-md border border-input bg-panel px-3 text-sm" aria-label="方向筛选"><option value="">全部方向</option><option value="BUY">BUY</option><option value="SELL">SELL</option></select><select v-model="settled" class="h-9 rounded-md border border-input bg-panel px-3 text-sm" aria-label="结算筛选"><option value="-1">全部状态</option><option value="0">未结算</option><option value="1">已结算</option></select><select v-model="limit" class="h-9 rounded-md border border-input bg-panel px-3 text-sm" aria-label="数量"><option :value="20">20 条</option><option :value="50">50 条</option><option :value="200">200 条</option></select></div><UiSkeleton v-if="pending" class="h-96 rounded-lg" /><SignalTable v-else :signals="data || []" :active-market="activeMarket" /></div></template>
