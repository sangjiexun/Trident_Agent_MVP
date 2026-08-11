<script setup lang="ts">
import { computed } from 'vue'
import type { SignalAction } from '~~/shared/types/trident'

const props = defineProps<{ action: SignalAction; result?: string; vipTag?: string }>()
const actionClass = computed(
  () =>
    ({
      BUY: 'bg-long/15 text-long border-long/30',
      SELL: 'bg-short/15 text-short border-short/30',
      HOLD: 'bg-hold/15 text-hold border-hold/30',
    })[props.action],
)
const vipClass = computed(() =>
  props.vipTag?.includes('FED')
    ? 'bg-sky-500/15 text-sky-300'
    : props.vipTag?.includes('MUSK')
      ? 'bg-purple-500/15 text-purple-300'
      : 'bg-amber-500/15 text-amber-300',
)
</script>

<template>
  <div class="flex flex-wrap gap-1">
    <span class="rounded border px-1.5 py-0.5 text-[10px] font-semibold" :class="actionClass">{{
      action
    }}</span>
    <span
      v-if="result && result !== 'HOLD'"
      class="rounded px-1.5 py-0.5 text-[10px] font-semibold"
      :class="result === 'WIN' ? 'bg-long/15 text-long' : 'bg-short/15 text-short'"
      >{{ result }}</span
    >
    <span v-if="vipTag" class="rounded px-1.5 py-0.5 text-[10px] font-semibold" :class="vipClass">{{
      vipTag
    }}</span>
  </div>
</template>
