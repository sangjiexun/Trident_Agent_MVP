import tailwindcss from '@tailwindcss/vite'
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  compatibilityDate: '2026-01-01',
  devtools: { enabled: true },
  modules: [
    '@pinia/nuxt',
    '@nuxt/eslint',
    '@vueuse/nuxt',
  ],
  css: ['~/assets/css/tailwind.css'],
  vite: {
    plugins: [tailwindcss()] as any,
  },
  typescript: {
    strict: true,
    typeCheck: true,
  },
  runtimeConfig: {
    openrouterApiKey: process.env.OPENROUTER_API_KEY,
    tridentDbPath: process.env.TRIDENT_DB_PATH,
    public: {
      engineEnabled: process.env.TRIDENT_ENGINE_ENABLED !== 'false',
    },
  },
})
