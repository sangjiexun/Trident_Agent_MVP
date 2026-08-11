<script setup lang="ts">
import { formatPrice } from '~~/shared/lib/signalMath'
import type { MarketCategory } from '~~/shared/types/trident'

defineProps<{
  prices: Record<string, { price: number; change24h: number }>
  activeMarket: MarketCategory | 'ALL'
}>()
const all = ['BTC', 'ETH', 'SOL', 'XAU', 'WTI']
function visible(asset: string, market: MarketCategory | 'ALL') {
  return (
    market === 'ALL' ||
    (market === 'CRYPTO' && ['BTC', 'ETH', 'SOL'].includes(asset)) ||
    (market === 'GOLD' && asset === 'XAU') ||
    (market === 'OIL' && asset === 'WTI')
  )
}
</script>

<template>
  <div class="flex max-w-full gap-2 overflow-x-auto">
    <div
      v-for="asset in all.filter((item) => visible(item, activeMarket))"
      :key="asset"
      class="min-w-24 rounded-md border border-border/70 bg-panel px-2.5 py-1.5"
    >
      <div class="flex justify-between text-[10px] text-muted-foreground">
        <span>{{ asset }}</span>
        <span
          v-if="prices[asset]"
          :class="prices[asset].change24h >= 0 ? 'text-long' : 'text-short'"
        >
          {{ prices[asset].change24h >= 0 ? '+' : '' }}{{ prices[asset].change24h.toFixed(2) }}%
        </span>
      </div>
      <div class="font-mono text-xs">
        {{ prices[asset] ? formatPrice(prices[asset].price) : '—' }}
      </div>
    </div>
  </div>
</template>
