<script setup lang="ts">
defineProps<{ value: string }>()
</script>

<template>
  <div v-if="value" class="space-y-2">
    <div
      v-for="(part, index) in value.split(/\n+/).filter(Boolean)"
      :key="`${index}-${part}`"
      class="rounded border border-border/60 bg-background/50 p-3 text-sm"
    >
      {{ part }}
    </div>
  </div>
  <div v-else class="text-sm text-muted-foreground">暂无推导链</div>
</template>
