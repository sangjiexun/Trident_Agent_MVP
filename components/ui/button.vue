<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'default' | 'outline' | 'ghost' | 'destructive'; size?: 'default' | 'sm' | 'lg' }>(), {
  variant: 'default',
  size: 'default',
})
</script>
<template><button class="inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50" :class="{ 'bg-primary text-primary-foreground': variant === 'default', 'border border-input bg-transparent': variant === 'outline', 'hover:bg-accent': variant === 'ghost', 'bg-destructive text-white': variant === 'destructive', 'h-8 px-3': size === 'sm', 'h-10 px-6': size === 'lg' }"><slot /></button></template>
