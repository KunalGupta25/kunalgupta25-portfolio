import 'server-only'
import { NextResponse } from 'next/server'

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status })

/** Rejects cross-site writes: browsers always send Origin on cross-origin POST/PATCH/DELETE. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host')
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

export async function readJson(request: Request, limit = 200_000): Promise<Record<string, unknown> | null> {
  if (!request.headers.get('content-type')?.includes('application/json')) return null
  try {
    const text = await request.text()
    if (text.length > limit) return null
    const body = JSON.parse(text)
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null
  } catch {
    return null
  }
}

export const str = (value: unknown, max = 200) => (typeof value === 'string' ? value.trim().slice(0, max) : '')
export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)

const buckets = new Map<string, { count: number; reset: number }>()

/**
 * In-memory limiter (single server process). The client IP header is only trustworthy behind a
 * reverse proxy, so a global ceiling applies as well.
 */
export function rateLimited(request: Request, name: string, perClient: number, global: number): boolean {
  const ip = request.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'local'
  const now = Date.now()
  if (buckets.size > 5000) for (const [k, v] of buckets) if (v.reset < now) buckets.delete(k)
  let limited = false
  for (const [key, max] of [[`${name}:${ip}`, perClient], [`${name}:*`, global]] as const) {
    let bucket = buckets.get(key)
    if (!bucket || bucket.reset < now) buckets.set(key, (bucket = { count: 0, reset: now + 15 * 60_000 }))
    if (++bucket.count > max) limited = true
    if (limited) break
  }
  return limited
}
