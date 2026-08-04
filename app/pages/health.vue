<script setup lang="ts">
import { computed } from 'vue'
import { useFetch } from '#imports'
import type { HealthStatus } from '~~/shared/types/trident'

const { data, pending, refresh } = await useFetch<HealthStatus>('/api/health')
const checks = computed(() =>
  data.value
    ? [
        { label: '数据库路径', value: data.value.db_path },
        { label: '数据库存在', value: data.value.db_exists ? '是' : '否' },
        { label: 'SSE 客户端', value: String(data.value.sse_clients) },
        { label: '引擎 enabled', value: data.value.engine?.enabled || 'false' },
        { label: '引擎 running', value: data.value.engine?.running || 'false' },
      ]
    : [],
)
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-5">
    <div class="flex items-center justify-between">
      <div>
        <p class="text-xs uppercase tracking-[0.2em] text-primary">Runtime observability</p>
        <h1 class="text-2xl font-semibold">系统健康</h1>
      </div>
      <UiButton variant="outline" size="sm" @click="refresh"> 刷新 </UiButton>
    </div>
    <UiSkeleton v-if="pending" class="h-64 rounded-lg" /><UiCard
      v-else
      class="border-border/70 bg-panel/70"
    >
      <UiCardContent class="grid gap-3 p-5 sm:grid-cols-2">
        <div
          v-for="check in checks"
          :key="check.label"
          class="rounded-lg border border-border/60 bg-background/40 p-4"
        >
          <div class="text-xs text-muted-foreground">
            {{ check.label }}
          </div>
          <div class="mt-2 break-all font-mono text-sm">
            {{ check.value }}
          </div>
        </div>
      </UiCardContent>
    </UiCard>
    <p class="text-xs text-muted-foreground">
      当前后端未提供各上游最近成功时间，因此页面不虚构该指标。
    </p>
  </div>
</template>
