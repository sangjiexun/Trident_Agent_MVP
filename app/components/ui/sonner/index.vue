<script setup lang="ts">
defineProps<{ message?: string }>()
</script>
<template><div v-if="message" role="status" aria-live="polite" class="fixed bottom-4 right-4 z-50 rounded-md border bg-card px-4 py-3 text-sm shadow-lg">{{ message }}</div><slot v-else /></template>
