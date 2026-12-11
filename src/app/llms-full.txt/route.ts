import { llmsText } from '@/lib/server/llms'

export const dynamic = 'force-dynamic'

export function GET() {
  return new Response(llmsText(true), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=900' } })
}
