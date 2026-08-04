<script setup lang="ts">
const props = withDefaults(defineProps<{ open?: boolean }>(), { open: false })
const emit = defineEmits<{ 'update:open': [value: boolean] }>()
</script>
<template>
  <Teleport to="body">
    <div v-if="props.open" class="fixed inset-0 z-50 bg-black/50" @click="emit('update:open', false)">
      <aside class="fixed inset-y-0 right-0 w-full max-w-md border-l bg-card p-6 shadow-xl" role="dialog" aria-modal="true" @click.stop>
        <button type="button" class="absolute right-4 top-4 text-muted-foreground" aria-label="Close" @click="emit('update:open', false)">×</button>
        <slot />
      </aside>
    </div>
  </Teleport>
</template>
