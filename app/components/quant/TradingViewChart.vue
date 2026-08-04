<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const props = defineProps<{ symbol: string }>()
const host = ref<HTMLElement | null>(null)
let script: HTMLScriptElement | null = null
onMounted(() => {
  script = document.createElement('script')
  script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js'
  script.async = true
  script.textContent = JSON.stringify({
    symbol: props.symbol,
    width: '100%',
    height: 320,
    locale: 'en',
    dateRange: '1M',
    colorTheme: 'dark',
    isTransparent: true,
    autosize: true,
  })
  host.value?.appendChild(script)
})
onBeforeUnmount(() => {
  script?.remove()
  script = null
  if (host.value) {
    host.value.innerHTML = ''
  }
})
</script>

<template>
  <div
    ref="host"
    class="h-full min-h-72 overflow-hidden rounded-lg border border-border/70 bg-panel/70"
  />
</template>
