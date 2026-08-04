import { defineNitroPlugin } from 'nitropack/runtime'
import { startEngine, stopEngine } from '../engine'

export default defineNitroPlugin((nitroApp) => {
  if (process.env.TRIDENT_ENGINE_ENABLED === 'true') startEngine()
  nitroApp.hooks.hook('close', async () => {
    await stopEngine()
  })
})
