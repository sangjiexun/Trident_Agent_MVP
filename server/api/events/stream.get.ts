import { createEventStream, defineEventHandler } from 'h3'
import { eventBus } from '../../utils/eventBus'

export default defineEventHandler((event) => {
  const stream = createEventStream(event)
  const unsubscribe = eventBus.subscribe((payload) => {
    void stream.push(JSON.stringify(payload))
  })
  const heartbeat = setInterval(() => {
    void stream.push(': keepalive')
  }, 1000)
  stream.onClosed(async () => {
    clearInterval(heartbeat)
    unsubscribe()
    await stream.close()
  })
  return stream.send()
})
