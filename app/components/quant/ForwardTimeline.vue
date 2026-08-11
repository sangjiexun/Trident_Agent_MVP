<script setup lang="ts">
import type { ApiEvent } from '~~/shared/types/trident'

defineProps<{ event: ApiEvent }>()
</script>

<template>
  <div class="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
    <div
      v-for="point in [
        { label: 'Entry', value: event.entry_price },
        { label: 'Max', value: event.max_price },
        { label: 'Min', value: event.min_price },
        { label: 'Exit', value: event.exit_price },
      ]"
      :key="point.label"
      class="rounded border border-border/70 p-3"
    >
      <div class="text-muted-foreground">
        {{ point.label }}
      </div>
      <div class="mt-1 font-mono text-sm">
        {{ point.value ?? '—' }}
      </div>
    </div>
  </div>
</template>
