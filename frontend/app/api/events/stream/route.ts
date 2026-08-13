// Vercel Serverless API route — GET /api/events/stream (SSE)
// Demo 模式：模拟实时推送示例信号（每 3s 重放一条，全部重放后周期心跳）。
// 生产模式：NEXT_PUBLIC_API_URL 指向真实后端时本路由不生效。
import { demoEvents } from '@/lib/demo-events'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`))
        } catch {
          // controller closed
        }
      }

      // 先推价格心跳，让前端 Binance 连接状态有反馈
      send({ type: 'price_update', asset: 'XAU', price: 2358.4 })
      send({ type: 'price_update', asset: 'WTI', price: 86.2 })

      // 逐条重放示例事件（模拟实时到达）
      let idx = 0
      const timer = setInterval(() => {
        if (idx < demoEvents.length) {
          send(demoEvents[idx])
          idx += 1
        } else {
          send({ type: 'price_update', asset: 'XAU', price: 2358.4 + Math.random() })
        }
      }, 3000)

      const closer = setTimeout(() => {
        clearInterval(timer)
        try { controller.close() } catch { /* already closed */ }
      }, 30000)

      // 客户端断开时清理
      request.signal.addEventListener('abort', () => {
        clearInterval(timer)
        clearTimeout(closer)
        try { controller.close() } catch { /* already closed */ }
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
