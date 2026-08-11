<script setup lang="ts">
import type { MarketCategory } from '~~/shared/types/trident'

defineProps<{ modelValue: MarketCategory | 'ALL' }>()
const emit = defineEmits<{ 'update:modelValue': [value: MarketCategory | 'ALL'] }>()
const tabs: Array<MarketCategory | 'ALL'> = ['ALL', 'CRYPTO', 'GOLD', 'OIL', 'MACRO']
</script>

<template>
  <UiTabs
    :model-value="modelValue"
    @update:model-value="
      (value: string) => emit('update:modelValue', value as MarketCategory | 'ALL')
    "
  >
    <UiTabsList>
      <UiTabsTrigger v-for="tab in tabs" :key="tab" :value="tab">
        {{ tab }}
      </UiTabsTrigger>
    </UiTabsList>
  </UiTabs>
</template>
