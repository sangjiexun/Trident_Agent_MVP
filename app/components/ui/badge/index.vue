<script setup lang="ts">
withDefaults(defineProps<{ variant?: 'default' | 'secondary' | 'outline' | 'destructive' }>(), { variant: 'default' })
</script>
<template><span class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors" :class="{ 'border-transparent bg-primary text-primary-foreground': variant === 'default', 'border-transparent bg-secondary text-secondary-foreground': variant === 'secondary', 'text-foreground': variant === 'outline', 'border-transparent bg-destructive text-destructive-foreground': variant === 'destructive' }"><slot /></span></template>
