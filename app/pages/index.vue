<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'vue-sonner'

const activeTab = ref('signals')
const sheetOpen = ref(false)

function showToast() {
  toast.success('Signal copied')
}
</script>

<template>
  <main class="min-h-screen p-6">
    <section class="mx-auto max-w-5xl space-y-6">
      <header>
        <h1 class="text-2xl font-semibold tracking-tight">Trident Quant Terminal</h1>
        <p class="mt-2 text-muted-foreground">Nuxt 4 / Nitro migration scaffold</p>
      </header>
      <UiTabs v-model="activeTab" class="w-full">
        <UiTabsList>
          <UiTabsTrigger value="signals">Signals</UiTabsTrigger>
          <UiTabsTrigger value="market">Market</UiTabsTrigger>
        </UiTabsList>
        <UiTabsContent value="signals">
          <UiCard class="mt-4 p-4">
            <div class="flex items-center justify-between">
              <div>
                <h2 class="font-medium">Signals</h2>
                <UiBadge class="mt-2">LIVE</UiBadge>
              </div>
              <div class="flex gap-2">
                <UiButton variant="outline" @click="showToast">Notify</UiButton>
                <UiButton @click="sheetOpen = true">Open details</UiButton>
              </div>
            </div>
            <UiTable class="mt-4">
              <UiTableHeader>
                <UiTableRow>
                  <UiTableHead>Asset</UiTableHead>
                  <UiTableHead>Action</UiTableHead>
                  <UiTableHead>Score</UiTableHead>
                </UiTableRow>
              </UiTableHeader>
              <UiTableBody>
                <UiTableRow>
                  <UiTableCell>BTC</UiTableCell>
                  <UiTableCell class="text-long">BUY</UiTableCell>
                  <UiTableCell>0.72</UiTableCell>
                </UiTableRow>
              </UiTableBody>
            </UiTable>
          </UiCard>
        </UiTabsContent>
        <UiTabsContent value="market">
          <UiCard class="mt-4 p-4">Market snapshot ready.</UiCard>
        </UiTabsContent>
      </UiTabs>
      <UiSheet v-model:open="sheetOpen">
        <UiSheetContent>
          <UiSheetHeader>
            <UiSheetTitle>Signal details</UiSheetTitle>
            <UiSheetDescription>Generated shadcn-vue Sheet powered by reka-ui.</UiSheetDescription>
          </UiSheetHeader>
        </UiSheetContent>
      </UiSheet>
      <UiSonner />
    </section>
  </main>
</template>
