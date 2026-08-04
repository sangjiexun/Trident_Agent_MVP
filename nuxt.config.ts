import tailwindcss from '@tailwindcss/vite'
import { defineNuxtConfig } from 'nuxt/config'
import type { NuxtConfig } from 'nuxt/schema'

const vitePlugins = [tailwindcss()] as unknown as NonNullable<NuxtConfig['vite']>['plugins']

export default defineNuxtConfig({
  modules: [
    '@pinia/nuxt',
    [
      '@nuxt/eslint',
      {
        config: {
          stylistic: false,
        },
      },
    ],
    '@vueuse/nuxt',
    'shadcn-nuxt',
  ],
  devtools: { enabled: true },
  css: ['~/assets/css/tailwind.css'],
  runtimeConfig: {
    openrouterApiKey: process.env.OPENROUTER_API_KEY,
    tridentDbPath: process.env.TRIDENT_DB_PATH,
    engineEnabled: process.env.TRIDENT_ENGINE_ENABLED === 'true',
    agentLlmBaseUrl:
      process.env.AGENT_LLM_BASE_URL ||
      process.env.DEEPSEEK_BASE_URL ||
      'https://api.deepseek.com/v1',
    agentLlmApiKey: process.env.AGENT_LLM_API_KEY || process.env.DEEPSEEK_API_KEY,
    agentLlmModel: process.env.AGENT_LLM_MODEL || process.env.DEEPSEEK_MODEL || 'deepseek-chat',
    realtimeFilterModel: process.env.REALTIME_FILTER_MODEL || 'deepseek/deepseek-chat',
    realtimeFilterTimeoutS: process.env.REALTIME_FILTER_TIMEOUT_S || '3',
    feishuWebhookUrl: process.env.FEISHU_WEBHOOK_URL,
    financialJuiceCookie: process.env.FJ_COOKIE,
    httpProxy: process.env.HTTP_PROXY,
    httpsProxy: process.env.HTTPS_PROXY,
    doubaoApiKey: process.env.DOUBAO_API_KEY,
    doubaoBaseUrl: process.env.DOUBAO_BASE_URL,
    doubaoModel: process.env.DOUBAO_MODEL,
  },
  compatibilityDate: '2026-01-01',
  vite: {
    plugins: vitePlugins,
  },
  typescript: {
    strict: true,
    typeCheck: process.env.NODE_ENV !== 'development',
  },
})
