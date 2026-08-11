<script setup lang="ts">
import type { ApiEvent } from '~~/shared/types/trident'

defineProps<{ event: ApiEvent }>()
</script>

<template>
  <div class="grid grid-cols-2 gap-2 text-xs">
    <div
      v-for="model in [
        { name: 'DeepSeek', action: event.deepseek_action, reason: event.deepseek_reasoning },
        { name: 'Gemini', action: event.gemini_action, reason: event.gemini_reasoning },
        { name: 'Grok', action: event.grok_action, reason: event.grok_reasoning },
        { name: 'ChatGPT', action: event.chatgpt_action, reason: event.chatgpt_reasoning },
      ]"
      :key="model.name"
      class="rounded border border-border/60 p-2"
    >
      <div class="font-semibold">
        {{ model.name }} <span class="text-primary">{{ model.action }}</span>
      </div>
      <p class="mt-1 text-muted-foreground">
        {{ model.reason || '—' }}
      </p>
    </div>
  </div>
</template>
