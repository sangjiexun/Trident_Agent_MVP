<script setup lang="ts">
import { computed } from 'vue'
const props = withDefaults(defineProps<{ modelValue?: string; items?: readonly string[] }>(), { modelValue: '' })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const active = computed(() => props.modelValue || props.items?.[0] || '')
</script>
<template>
  <div class="w-full" role="tablist">
    <div v-if="items?.length" class="inline-flex h-9 items-center justify-center rounded-lg bg-muted p-1 text-muted-foreground">
      <button v-for="item in items" :key="item" type="button" role="tab" class="rounded-md px-3 py-1 text-sm font-medium transition-colors" :class="active === item ? 'bg-background text-foreground shadow' : 'hover:bg-background/50'" :aria-selected="active === item" @click="emit('update:modelValue', item)">{{ item }}</button>
    </div>
    <slot :active="active" />
  </div>
</template>
