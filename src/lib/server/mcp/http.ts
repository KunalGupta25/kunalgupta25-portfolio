import 'server-only'
import { NextResponse } from 'next/server'

export const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type, mcp-protocol-version, mcp-session-id',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-expose-headers': 'www-authenticate',
}
export const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  NextResponse.json(data, { status, headers: { ...CORS, 'cache-control': 'no-store', ...extra } })
export const preflight = () => new NextResponse(null, { status: 204, headers: CORS })
export const oauthError = (error: string, description: string, status = 400) => json({ error, error_description: description }, status)

export async function formOrJson(request: Request): Promise<Record<string, string>> {
  const text = (await request.text()).slice(0, 20_000)
  const out: Record<string, string> = {}
  if (request.headers.get('content-type')?.includes('application/json')) {
    try { for (const [k, v] of Object.entries(JSON.parse(text))) if (typeof v === 'string') out[k] = v } catch {}
  } else for (const [k, v] of new URLSearchParams(text)) out[k] = v
  return out
}
