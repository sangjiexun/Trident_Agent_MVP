<script setup lang="ts">
import { computed, ref } from 'vue'
import { useFetch, useRoute } from '#imports'
import type { ApiEvent } from '~~/shared/types/trident'

const route = useRoute()
const { data } = await useFetch<ApiEvent[]>('/api/events', { default: () => [] })
const event = computed(
  () => data.value?.find((item) => item.id === Number(route.params.id)) ?? null,
)
const contextOpen = ref(false)
</script>

<template>
  <div v-if="event" class="mx-auto max-w-5xl space-y-5">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p class="text-xs uppercase tracking-[0.2em] text-primary">Signal detail #{{ event.id }}</p>
        <h1 class="text-2xl font-semibold">
          {{ event.target_asset }} · {{ event.market_category }}
        </h1>
        <p class="text-sm text-muted-foreground">
          {{ event.ai_time }}
        </p>
      </div>
      <SignalBadge :action="event.action" :result="event.is_correct" :vip-tag="event.vip_tag" />
    </div>
    <UiCard class="border-border/70 bg-panel/70">
      <UiCardHeader><UiCardTitle>原始新闻</UiCardTitle></UiCardHeader
      ><UiCardContent class="leading-7">
        {{ event.news_text }}
      </UiCardContent>
    </UiCard>
    <div class="grid gap-4 lg:grid-cols-2">
      <UiCard class="border-border/70 bg-panel/70">
        <UiCardHeader><UiCardTitle>推导链</UiCardTitle></UiCardHeader
        ><UiCardContent><ReasoningPath :value="event.reasoning_path" /></UiCardContent> </UiCard
      ><UiCard class="border-border/70 bg-panel/70">
        <UiCardHeader><UiCardTitle>多模型共识</UiCardTitle></UiCardHeader
        ><UiCardContent><ConsensusPanel :event="event" /></UiCardContent>
      </UiCard>
    </div>
    <UiCard class="border-border/70 bg-panel/70">
      <UiCardHeader><UiCardTitle>前向验证时间线</UiCardTitle></UiCardHeader
      ><UiCardContent class="space-y-4">
        <ForwardTimeline :event="event" />
        <div class="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            MFE <strong>{{ event.mfe_pct ?? '—' }}%</strong>
          </div>
          <div>
            MAE <strong>{{ event.mae_pct ?? '—' }}%</strong>
          </div>
          <div>
            PnL <strong>{{ event.forward_pnl ?? '—' }}%</strong>
          </div>
          <div>
            耗时 <strong>{{ event.mfe_time_mins ?? '—' }}m</strong>
          </div>
        </div>
      </UiCardContent> </UiCard
    ><UiCollapsible
      v-model:open="contextOpen"
      class="rounded-lg border border-border/70 bg-panel/70 p-4"
    >
      <UiCollapsibleTrigger class="text-sm font-medium">
        查看 decision_context JSON </UiCollapsibleTrigger
      ><UiCollapsibleContent>
        <pre class="mt-3 max-h-80 overflow-auto rounded bg-black/30 p-3 text-xs">{{
          event.decision_context
        }}</pre>
      </UiCollapsibleContent>
    </UiCollapsible>
  </div>
  <UiCard v-else class="py-20 text-center">
    <UiCardContent>未找到该信号。</UiCardContent>
  </UiCard>
</template>
