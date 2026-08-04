<script setup lang="ts">
import { computed } from 'vue'
import type { ApiEvent, MarketCategory } from '~~/shared/types/trident'

const props = defineProps<{ events: ApiEvent[]; activeMarket: MarketCategory | 'ALL' }>()
const emit = defineEmits<{ select: [event: ApiEvent] }>()
const filtered = computed(() =>
  props.events.filter(
    (event) => props.activeMarket === 'ALL' || event.market_category === props.activeMarket,
  ),
)
</script>

<template>
  <UiCard class="border-border/70 bg-panel/70">
    <UiCardHeader class="flex-row items-center justify-between">
      <div>
        <UiCardTitle class="text-base"> 实时事件流 </UiCardTitle
        ><UiCardDescription>最新事件优先，最多保留 100 条</UiCardDescription>
      </div>
      <span class="text-xs text-muted-foreground">{{ filtered.length }}</span>
    </UiCardHeader>
    <UiCardContent>
      <UiScrollArea class="h-[520px] pr-3">
        <div class="space-y-2">
          <UiButton
            v-for="event in filtered"
            :key="event.id"
            variant="ghost"
            class="block w-full rounded-lg border border-border/60 bg-background/40 p-3 text-left transition hover:border-primary/50 hover:bg-accent/40"
            @click="emit('select', event)"
          >
            <div class="mb-2 flex items-center justify-between gap-2">
              <SignalBadge
                :action="event.action"
                :result="event.is_correct"
                :vip-tag="event.vip_tag"
              /><span class="text-[10px] text-muted-foreground">{{ event.ai_time }}</span>
            </div>
            <div class="line-clamp-2 text-sm">
              {{ event.news_text || event.reason }}
            </div>
            <div class="mt-2 flex justify-between text-[10px] text-muted-foreground">
              <span>{{ event.target_asset }} · {{ event.market_category }}</span
              ><span>score {{ event.score.toFixed(2) }}</span>
            </div>
          </UiButton>
          <div v-if="!filtered.length" class="py-20 text-center text-sm text-muted-foreground">
            暂无事件，等待 SSE 增量
          </div>
        </div>
      </UiScrollArea>
    </UiCardContent>
  </UiCard>
</template>
