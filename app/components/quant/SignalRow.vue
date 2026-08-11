<script setup lang="ts">
import { formatPrice, tradingPair } from '~~/shared/lib/signalMath'
import type { TradingSignal } from '~~/shared/types/trident'

defineProps<{ signal: TradingSignal }>()
</script>

<template>
  <div
    class="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 border-b border-border/50 px-3 py-3 text-sm"
  >
    <div>
      <NuxtLink :to="`/signals/${signal.id}`" class="font-medium hover:text-primary"
        >{{ signal.asset
        }}<span class="ml-2 text-[10px] text-muted-foreground">{{
          tradingPair(signal.asset, signal.market_category)
        }}</span></NuxtLink
      >
      <div class="mt-1 text-xs text-muted-foreground line-clamp-1">
        {{ signal.reasoning }}
      </div>
    </div>
    <SignalBadge :action="signal.action" :result="signal.is_correct" /><span
      class="font-mono text-xs"
      >{{ signal.entry_price == null ? '—' : formatPrice(signal.entry_price) }}</span
    ><span class="font-mono text-xs" :class="signal.score >= 0 ? 'text-long' : 'text-short'">{{
      signal.score.toFixed(2)
    }}</span>
  </div>
</template>
