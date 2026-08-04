<script setup lang="ts">defineProps<{ open?: boolean }>()</script>
<template><aside v-if="open" class="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l bg-card p-6 shadow-xl"><slot /></aside></template>
