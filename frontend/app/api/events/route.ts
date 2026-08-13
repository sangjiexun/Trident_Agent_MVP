// Vercel Serverless API route — GET /api/events
// 返回示例信号（Demo 模式）。生产模式：NEXT_PUBLIC_API_URL 指向真实后端时本路由不生效。
import { demoEvents } from '@/lib/demo-events'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  return Response.json(demoEvents)
}
