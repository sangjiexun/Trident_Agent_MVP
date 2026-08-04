<script setup lang="ts">defineProps<{ open?: boolean }>()</script>
<template><div v-if="open"><slot /></div></template>
