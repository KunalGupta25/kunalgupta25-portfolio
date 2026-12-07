import { NextResponse } from 'next/server'
import { authConfigured, changePassword, checkCredentials, createSession, destroySession, isAdmin } from '@/lib/server/auth'
import { fail, rateLimited, readJson, sameOrigin, str } from '@/lib/server/http'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ action: string }> }

export async function GET(_request: Request, { params }: Context) {
  if ((await params).action !== 'session') return fail('Not found', 404)
  return NextResponse.json({ authenticated: await isAdmin(), configured: authConfigured() })
}

export async function POST(request: Request, { params }: Context) {
  const { action } = await params
  if (!sameOrigin(request)) return fail('Cross-site request blocked', 403)
  if (action === 'logout') {
    await destroySession()
    return NextResponse.json({ ok: true })
  }
  if (action === 'password') {
    if (!(await isAdmin())) return fail('Unauthorised', 401)
    if (rateLimited(request, 'password', 6, 40)) return fail('Too many attempts. Try again later.', 429)
    const body = await readJson(request)
    const problem = changePassword(String(body?.current ?? '').slice(0, 200), String(body?.next ?? '').slice(0, 200))
    if (problem) return fail(problem, 400)
    const proto = request.headers.get('x-forwarded-proto') || new URL(request.url).protocol.replace(':', '')
    await createSession(proto === 'https')
    return NextResponse.json({ ok: true })
  }
  if (action !== 'login') return fail('Not found', 404)
  if (!authConfigured()) return fail('Admin login is not set up yet. Run "npm run setup" on the server.', 503)
  if (rateLimited(request, 'login', 8, 40)) return fail('Too many attempts. Try again in 15 minutes.', 429)
  const body = await readJson(request)
  const password = typeof body?.password === 'string' ? body.password.slice(0, 200) : ''
  if (!checkCredentials(str(body?.email), password)) return fail('Wrong email or password.', 401)
  const proto = request.headers.get('x-forwarded-proto') || new URL(request.url).protocol.replace(':', '')
  await createSession(proto === 'https')
  return NextResponse.json({ ok: true })
}
