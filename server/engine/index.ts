import { getDatabase } from '../db'
import { financialJuiceIngest } from './ingest/financialjuice'
import { treeNewsIngest } from './ingest/treenews'
import { aiWorker } from './ai/worker'
import { forwardTracker } from './forward'

interface EngineRuntime {
  controller: AbortController
  tasks: Promise<void>[]
  stopping: boolean
}

let runtime: EngineRuntime | undefined

function supervise(
  name: string,
  task: (signal: AbortSignal) => Promise<void>,
  signal: AbortSignal,
  delayMs: number,
): Promise<void> {
  return (async () => {
    while (!signal.aborted) {
      try {
        await task(signal)
      } catch (error) {
        console.error(`[ENGINE:${name}] crashed`, error)
      }
      if (!signal.aborted) await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  })()
}

export function engineEnabled(): boolean {
  return process.env.TRIDENT_ENGINE_ENABLED === 'true'
}

export function startEngine(): void {
  if (runtime || !engineEnabled()) return
  getDatabase()
  const controller = new AbortController()
  runtime = {
    controller,
    stopping: false,
    tasks: [
      supervise('ingest-fj', financialJuiceIngest, controller.signal, 5000),
      supervise('ingest-tree', treeNewsIngest, controller.signal, 5000),
      supervise('ai-worker', aiWorker, controller.signal, 1000),
      supervise('forward', forwardTracker, controller.signal, 1000),
    ],
  }
  console.info('[ENGINE] started')
}

export async function stopEngine(): Promise<void> {
  if (!runtime || runtime.stopping) return
  runtime.stopping = true
  runtime.controller.abort()
  await Promise.allSettled(runtime.tasks)
  runtime = undefined
  console.info('[ENGINE] stopped')
}

export function engineStatus(): { enabled: boolean; running: boolean } {
  return { enabled: engineEnabled(), running: Boolean(runtime) }
}
