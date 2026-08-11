<script setup lang="ts">
defineProps<{ label: string; connected: boolean }>()
</script>

<template>
  <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
    <span
      class="size-2 rounded-full"
      :class="connected ? 'bg-primary pulse-dot' : 'bg-muted-foreground/50'"
    />{{ label }}
  </div>
</template>
