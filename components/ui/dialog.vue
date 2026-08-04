<script setup lang="ts">defineProps<{ open?: boolean }>()</script>
<template><div v-if="open" class="fixed inset-0 z-50 grid place-items-center bg-black/60"><div class="w-full max-w-lg rounded-lg border bg-card p-6"><slot /></div></div></template>
