<script setup lang="ts">
import { ref } from 'vue'

const activeTab = ref('Signals')
const sheetOpen = ref(false)
const toast = ref('')

function showToast() {
  toast.value = 'Signal copied'
  window.setTimeout(() => { toast.value = '' }, 1800)
}
</script>

<template>
  <main class="min-h-screen p-6">
    <section class="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 class="text-2xl font-semibold tracking-tight">Trident Quant Terminal</h1>
        <p class="mt-2 text-muted-foreground">Nuxt 4 / Nitro migration scaffold</p>
      </header>
      <UiTabs v-model="activeTab" :items="['Signals', 'Market']">
        <template #default="{ active }">
          <UiCard class="mt-4 p-4">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="font-medium">{{ active }}</h2>
                <UiBadge class="mt-2">LIVE</UiBadge>
              </div>
              <div class="flex gap-2">
                <UiButton variant="outline" @click="showToast">Notify</UiButton>
                <UiButton @click="sheetOpen = true">Open details</UiButton>
              </div>
            </div>
            <UiTable class="mt-4">
              <thead><tr><th class="p-2 text-left">Asset</th><th class="p-2 text-left">Action</th><th class="p-2 text-left">Score</th></tr></thead>
              <tbody><tr><td class="p-2">BTC</td><td class="p-2 text-long">BUY</td><td class="p-2">0.72</td></tr></tbody>
            </UiTable>
          </UiCard>
        </template>
      </UiTabs>
      <UiSheet v-model:open="sheetOpen">
        <h2 class="text-lg font-semibold">Signal details</h2>
        <p class="mt-2 text-sm text-muted-foreground">Interactive shadcn-compatible sheet.</p>
      </UiSheet>
      <UiSonner :message="toast" />
    </section>
  </main>
</template>
