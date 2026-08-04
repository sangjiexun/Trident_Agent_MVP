<script setup lang="ts">
import { nextTick, onMounted, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { renderSafeMarkdown } from '~/lib/markdown'

const messages = ref<
  Array<{
    role: 'user' | 'assistant'
    content: string
    sql?: string
    rows?: Array<Record<string, unknown>>
  }>
>([])
const input = ref('')
const pending = ref(false)
const scroll = ref<HTMLElement | null>(null)
onMounted(() => {
  try {
    messages.value = JSON.parse(sessionStorage.getItem('trident-copilot') || '[]')
  } catch {
    messages.value = []
  }
})
watch(
  messages,
  (value) => {
    if (import.meta.client) {
      sessionStorage.setItem('trident-copilot', JSON.stringify(value))
    }
    void nextTick(() => {
      if (scroll.value) {
        scroll.value.scrollTop = scroll.value.scrollHeight
      }
    })
  },
  { deep: true },
)
async function send() {
  const value = input.value.trim()
  if (!value || pending.value) return
  messages.value.push({ role: 'user', content: value })
  input.value = ''
  pending.value = true
  try {
    const result = await $fetch<{
      reply: string
      sql: string
      rows: Array<Record<string, unknown>>
      error: string
    }>('/api/agent_chat', {
      method: 'POST',
      body: { user_message: value, active_market: 'ALL', context: {} },
    })
    messages.value.push({
      role: 'assistant',
      content: result.reply,
      sql: result.sql,
      rows: result.rows,
    })
    if (result.error) toast.error(result.error)
  } catch {
    toast.error('Copilot 请求失败')
  } finally {
    pending.value = false
  }
}
function keydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    void send()
  }
}
</script>

<template>
  <UiCard class="border-border/70 bg-panel/70">
    <UiCardHeader
      ><UiCardTitle>Data Copilot</UiCardTitle
      ><UiCardDescription
        >只读 SQL 分析助手 · Enter 发送，Shift+Enter 换行</UiCardDescription
      ></UiCardHeader
    ><UiCardContent>
      <div ref="scroll" class="mb-3 h-[480px] space-y-3 overflow-y-auto pr-2 thin-scroll">
        <div
          v-for="(message, index) in messages"
          :key="index"
          class="rounded-lg p-3 text-sm"
          :class="message.role === 'user' ? 'ml-8 bg-primary/10' : 'mr-8 bg-background/60'"
        >
          <div
            v-if="message.role === 'assistant'"
            class="prose prose-invert prose-sm max-w-none"
            v-html="renderSafeMarkdown(message.content)"
          />
          <div v-else class="whitespace-pre-wrap">
            {{ message.content }}
          </div>
          <UiCollapsible v-if="message.sql">
            <UiCollapsibleTrigger class="mt-3 text-xs text-primary">
              查看 SQL / 结果
            </UiCollapsibleTrigger>
            <UiCollapsibleContent class="mt-2 space-y-2">
              <code class="block overflow-x-auto rounded bg-black/30 p-2 text-[11px]">
                {{ message.sql }}
              </code>
              <pre class="max-h-48 overflow-auto rounded bg-black/30 p-2 text-[10px]">
              {{ JSON.stringify(message.rows?.slice(0, 20), null, 2) }}
            </pre
              >
            </UiCollapsibleContent>
          </UiCollapsible>
        </div>
        <div
          v-if="!messages.length"
          class="grid h-full place-items-center text-sm text-muted-foreground"
        >
          问我最近的 BUY 信号、未结算数量或市场情绪
        </div>
      </div>
      <div class="flex gap-2">
        <UiTextarea v-model="input" rows="2" placeholder="输入问题…" @keydown="keydown" />
        <UiButton :disabled="pending || !input.trim()" @click="send"> 发送 </UiButton>
      </div>
    </UiCardContent>
  </UiCard>
</template>
