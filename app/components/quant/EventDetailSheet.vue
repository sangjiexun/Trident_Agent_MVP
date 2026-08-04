<script setup lang="ts">
import type { ApiEvent } from '~~/shared/types/trident'

defineProps<{ open: boolean; event: ApiEvent | null }>()
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
</script>

<template>
  <UiSheet :open="open" @update:open="(value: boolean) => emit('update:open', value)">
    <UiSheetContent class="w-full overflow-y-auto sm:max-w-xl">
      <UiSheetHeader
        ><UiSheetTitle>信号详情</UiSheetTitle
        ><UiSheetDescription>{{ event?.source || '实时事件' }}</UiSheetDescription></UiSheetHeader
      >
      <div v-if="event" class="space-y-5 py-5">
        <div>
          <SignalBadge :action="event.action" :result="event.is_correct" :vip-tag="event.vip_tag" />
          <p class="mt-3 text-sm leading-6">
            {{ event.news_text }}
          </p>
        </div>
        <section>
          <h3 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            推导链
          </h3>
          <ReasoningPath :value="event.reasoning_path" />
        </section>
        <section>
          <h3 class="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            多模型共识
          </h3>
          <ConsensusPanel :event="event" />
        </section>
        <section class="grid grid-cols-2 gap-2 text-sm">
          <div class="rounded border border-border/70 p-3">
            MFE <strong>{{ event.mfe_pct ?? '—' }}%</strong>
          </div>
          <div class="rounded border border-border/70 p-3">
            MAE <strong>{{ event.mae_pct ?? '—' }}%</strong>
          </div>
          <div class="rounded border border-border/70 p-3">
            PnL <strong>{{ event.forward_pnl ?? '—' }}%</strong>
          </div>
          <div class="rounded border border-border/70 p-3">
            耗时 <strong>{{ event.mfe_time_mins ?? '—' }}m</strong>
          </div>
        </section>
      </div>
    </UiSheetContent>
  </UiSheet>
</template>
