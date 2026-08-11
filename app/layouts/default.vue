<script setup lang="ts">
import { Activity, BarChart3, Bot, HeartPulse, LayoutDashboard, Download } from 'lucide-vue-next'
import { computed } from 'vue'
import { useRoute, useState } from '#imports'
import { useEventStream } from '~/composables/useEventStream'
import { useLivePrices } from '~/composables/useLivePrices'
import type { MarketCategory } from '~~/shared/types/trident'

const route = useRoute()
const activeMarket = useState<MarketCategory | 'ALL'>('active-market', () => 'ALL')
const { status: streamStatus } = useEventStream()
const { connected: pricesConnected } = useLivePrices()

const nav = [
  { to: '/', label: '实时台', icon: LayoutDashboard },
  { to: '/signals', label: '信号台账', icon: BarChart3 },
  { to: '/copilot', label: 'Data Copilot', icon: Bot },
  { to: '/health', label: '系统健康', icon: HeartPulse },
]
const markets: Array<{ value: MarketCategory | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'ALL' },
  { value: 'CRYPTO', label: 'CRYPTO' },
  { value: 'GOLD', label: 'GOLD' },
  { value: 'OIL', label: 'OIL' },
  { value: 'MACRO', label: 'MACRO' },
]
const streamLive = computed(() => streamStatus.value === 'connected')
const priceLive = computed(() => pricesConnected.value)
const exportHref = computed(() => `/api/export/excel?market=${activeMarket.value}`)
</script>

<template>
  <div class="min-h-screen bg-background text-foreground">
    <aside
      class="fixed inset-y-0 left-0 z-30 hidden w-52 border-r border-border/70 bg-panel/95 lg:block"
    >
      <div class="flex h-16 items-center gap-3 border-b border-border/70 px-5">
        <div class="grid size-8 place-items-center rounded-lg bg-primary/15 text-primary">
          <Activity class="size-4" />
        </div>
        <div>
          <div class="font-semibold tracking-tight">TRIDENT</div>
          <div class="text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
            Intelligence
          </div>
        </div>
      </div>
      <nav class="space-y-1 p-3" aria-label="主导航">
        <NuxtLink
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition hover:bg-accent hover:text-foreground"
          :class="{
            'bg-primary/10 text-primary':
              route.path === item.to || (item.to !== '/' && route.path.startsWith(item.to)),
          }"
        >
          <component :is="item.icon" class="size-4" />{{ item.label }}
        </NuxtLink>
      </nav>
      <div
        class="absolute bottom-4 left-3 right-3 rounded-lg border border-border/70 bg-background/60 p-3 text-xs"
      >
        <div class="mb-2 flex items-center gap-2 font-medium">
          <span class="size-2 rounded-full bg-primary pulse-dot" />系统在线
        </div>
        <div class="text-muted-foreground">SSE {{ streamStatus }}</div>
        <div class="text-muted-foreground">价格源 {{ priceLive ? 'connected' : 'waiting' }}</div>
      </div>
    </aside>
    <div class="lg:pl-52">
      <header class="sticky top-0 z-20 border-b border-border/70 bg-background/90 backdrop-blur">
        <div class="flex min-h-16 flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
          <div class="flex items-center gap-3 lg:hidden">
            <Activity class="size-5 text-primary" /><span class="font-semibold">TRIDENT</span>
          </div>
          <div
            class="flex items-center gap-1 overflow-x-auto rounded-lg border border-border/70 bg-panel p-1"
            aria-label="市场筛选"
          >
            <UiButton
              v-for="market in markets"
              :key="market.value"
              variant="ghost"
              class="rounded-md px-3 py-1.5 text-xs font-medium transition"
              :class="
                activeMarket === market.value
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:bg-accent hover:text-foreground'
              "
              @click="activeMarket = market.value"
            >
              {{ market.label }}
            </UiButton>
          </div>
          <div class="flex items-center gap-3">
            <ConnectionStatus label="SSE" :connected="streamLive" />
            <ConnectionStatus label="价格" :connected="priceLive" />
            <a :href="exportHref" class="hidden sm:inline-flex"
              ><UiButton size="sm" variant="outline"
                ><Download class="mr-2 size-3.5" />导出 Excel</UiButton
              ></a
            >
          </div>
        </div>
      </header>
      <main class="mx-auto max-w-[1800px] p-4 lg:p-6">
        <slot />
      </main>
    </div>
  </div>
</template>
