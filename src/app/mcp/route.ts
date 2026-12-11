import { NextResponse } from 'next/server'
import { rateLimited } from '@/lib/server/http'
import { handleRpc } from '@/lib/server/mcp/server'
import { publicBase, verifyAccess } from '@/lib/server/mcp/store'
import { CORS, json, preflight } from '@/lib/server/mcp/http'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

export const OPTIONS = preflight

export async function GET() {
  return new NextResponse('Use POST', { status: 405, headers: { ...CORS, allow: 'POST, OPTIONS' } })
}
export const DELETE = GET

export async function POST(request: Request) {
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') || '')?.[1] || ''
  const scope = verifyAccess(token)
  if (!scope) {
    return new NextResponse(JSON.stringify({ error: 'unauthorized' }), {
      status: 401,
      headers: {
        ...CORS, 'content-type': 'application/json',
        'www-authenticate': `Bearer resource_metadata="${publicBase(request)}/.well-known/oauth-protected-resource"`,
      },
    })
  }
  if (rateLimited(request, 'mcp', 600, 3000)) return json({ error: 'Too many requests' }, 429)
  let body: unknown
  try {
    const text = await request.text()
    if (text.length > 15_000_000) return json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Request too large' } }, 413)
    body = JSON.parse(text)
  } catch {
    return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400)
  }
  const messages = Array.isArray(body) ? body.slice(0, 20) : [body]
  const replies = (await Promise.all(messages.map((m) => handleRpc(m as never, scope)))).filter(Boolean)
  if (!replies.length) return new NextResponse(null, { status: 202, headers: CORS })
  return json(Array.isArray(body) ? replies : replies[0])
}
