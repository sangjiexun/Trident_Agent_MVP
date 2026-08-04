import { defineStore } from 'pinia'
import { reactive } from 'vue'

export const usePricesStore = defineStore('prices', () => {
  const prices = reactive<Record<string, { price: number, change24h: number, ts: number }>>({})
  function setPrice(asset: string, price: number, change24h = 0, ts = Date.now()) {
    prices[asset] = { price, change24h, ts }
  }
  return { prices, setPrice }
})
