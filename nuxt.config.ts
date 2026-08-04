import tailwindcss from '@tailwindcss/vite'
import { defineNuxtConfig } from 'nuxt/config'
import type { NuxtConfig } from 'nuxt/schema'

const vitePlugins = [tailwindcss()] as unknown as NonNullable<NuxtConfig['vite']>['plugins']

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  devtools: { enabled: true },
  modules: [
    '@pinia/nuxt',
    '@nuxt/eslint',
    '@vueuse/nuxt',
    'shadcn-nuxt',
  ],
  css: ['~/assets/css/tailwind.css'],
  vite: {
    plugins: vitePlugins,
  },
  typescript: {
    strict: true,
    typeCheck: process.env.NODE_ENV !== 'development',
  },
  runtimeConfig: {
    openrouterApiKey: process.env.OPENROUTER_API_KEY,
    tridentDbPath: process.env.TRIDENT_DB_PATH,
    engineEnabled: process.env.TRIDENT_ENGINE_ENABLED === 'true',
    agentLlmBaseUrl: process.env.AGENT_LLM_BASE_URL || process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/v1',
    agentLlmApiKey: process.env.AGENT_LLM_API_KEY || process.env.DEEPSEEK_API_KEY,
    agentLlmModel: process.env.AGENT_LLM_MODEL || process.env.DEEPSEEK_MODEL || 'deepseek-chat',
  },
})
