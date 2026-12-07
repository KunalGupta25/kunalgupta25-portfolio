import { NextResponse } from 'next/server'
import { authConfigured, checkCredentials } from '@/lib/server/auth'
import { rateLimited, sameOrigin } from '@/lib/server/http'
import { getClient, issueCode, redirectAllowed } from '@/lib/server/mcp/store'

export const dynamic = 'force-dynamic'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const HEADERS = {
  'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
}

const page = (body: string, status = 200) => new NextResponse(`<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Connect an AI client</title>
<style>
:root{color-scheme:light dark}body{font:16px/1.5 system-ui,sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#f6f4ef;color:#1d2420;padding:16px}
@media(prefers-color-scheme:dark){body{background:#111513;color:#e8ece9}.card{background:#1a1f1c!important;border-color:#2c342f!important}input[type=email],input[type=password]{background:#111513!important;color:inherit;border-color:#37413b!important}.muted{color:#9aa69f!important}}
.card{width:100%;max-width:420px;background:#fff;border:1px solid #ddd8cc;border-radius:14px;padding:28px}
h1{font-size:1.25rem;margin:0 0 6px}.muted{color:#5d6a62;font-size:.9rem;margin:0 0 18px}
label{display:block;font-size:.85rem;font-weight:600;margin:14px 0 4px}
input[type=email],input[type=password]{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #c9c3b5;border-radius:8px;font:inherit}
.opt{display:flex;gap:10px;align-items:flex-start;border:1px solid #c9c3b5;border-radius:8px;padding:10px 12px;margin-top:8px;font-weight:400;cursor:pointer}
.opt input{margin-top:4px}.opt b{display:block}.opt span{font-size:.85rem;color:#5d6a62}
.row{display:flex;gap:10px;margin-top:20px}button{flex:1;padding:11px;border-radius:8px;border:1px solid #1f6f5b;font:inherit;font-weight:600;cursor:pointer}
.go{background:#1f6f5b;color:#fff}.no{background:transparent;color:inherit;border-color:#9aa69f}.err{color:#b3261e;font-size:.9rem;margin-top:12px}
</style></head><body><main class="card">${body}</main></body></html>`, { status, headers: HEADERS })

type Params = { client_id: string; redirect_uri: string; state: string; challenge: string; scope: string; method: string; type: string }

function read(source: URLSearchParams | FormData): Params {
  const get = (k: string) => String(source.get(k) ?? '').slice(0, 2000)
  return { client_id: get('client_id'), redirect_uri: get('redirect_uri'), state: get('state'), challenge: get('code_challenge'),
    scope: get('scope'), method: get('code_challenge_method'), type: get('response_type') }
}

function check(p: Params) {
  const client = getClient(p.client_id)
  if (!client || !client.redirects.includes(p.redirect_uri) || !redirectAllowed(p.redirect_uri)) return { fail: 'This connection request is not valid. Start it again from your AI app.' }
  if (p.type !== 'code' || p.method !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(p.challenge)) return { fail: 'The request is missing a secure code challenge (PKCE S256).' }
  return { client }
}

function form(p: Params, name: string, host: string, error = '') {
  const wantsWrite = !p.scope || p.scope.split(/\s+/).includes('mcp:write')
  const hidden = ([['client_id', p.client_id], ['redirect_uri', p.redirect_uri], ['state', p.state], ['code_challenge', p.challenge],
    ['code_challenge_method', 'S256'], ['response_type', 'code'], ['scope', p.scope]] as const).map(([k, v]) => `<input type="hidden" name="${k}" value="${esc(v)}">`).join('')
  return page(`<h1>Connect “${esc(name)}”</h1>
<p class="muted">This app wants to manage your portfolio back office. After you sign in it returns to <b>${esc(host)}</b>. Only continue if you started this yourself.</p>
<form method="post" autocomplete="off">${hidden}
<label for="email">Admin email</label><input id="email" name="email" type="email" required autocomplete="username">
<label for="password">Admin password</label><input id="password" name="password" type="password" required autocomplete="current-password">
<label>Access</label>
<label class="opt"><input type="radio" name="access" value="read" checked><div><b>Read only</b><span>View leads, bookings, invoices and content.</span></div></label>
${wantsWrite ? `<label class="opt"><input type="radio" name="access" value="write"><div><b>Read and write</b><span>Also create and edit records, send webhook tests and run automations.</span></div></label>` : ''}
${error ? `<p class="err">${esc(error)}</p>` : ''}
<div class="row"><button class="no" name="decision" value="deny" formnovalidate>Cancel</button><button class="go" name="decision" value="allow">Sign in and allow</button></div></form>`, error ? 401 : 200)
}

export async function GET(request: Request) {
  if (!authConfigured()) return page('<h1>Not set up</h1><p class="muted">Admin login is not configured on this server.</p>', 503)
  const p = read(new URL(request.url).searchParams)
  const result = check(p)
  if ('fail' in result) return page(`<h1>Cannot connect</h1><p class="muted">${esc(result.fail ?? '')}</p>`, 400)
  return form(p, result.client!.name, new URL(p.redirect_uri).host)
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return page('<h1>Blocked</h1><p class="muted">Cross-site request.</p>', 403)
  const data = await request.formData()
  const p = read(data)
  const result = check(p)
  if ('fail' in result) return page(`<h1>Cannot connect</h1><p class="muted">${esc(result.fail ?? '')}</p>`, 400)
  const back = new URL(p.redirect_uri)
  if (p.state) back.searchParams.set('state', p.state)
  if (data.get('decision') === 'deny') {
    back.searchParams.set('error', 'access_denied')
    return NextResponse.redirect(back, 303)
  }
  const host = back.host
  if (rateLimited(request, 'oauth-login', 8, 40)) return form(p, result.client!.name, host, 'Too many attempts. Try again in 15 minutes.')
  const ok = checkCredentials(String(data.get('email') ?? ''), String(data.get('password') ?? '').slice(0, 200))
  if (!ok) return form(p, result.client!.name, host, 'Wrong email or password.')
  const wanted = p.scope ? p.scope.split(/\s+/) : ['mcp:write']
  const scope = data.get('access') === 'write' && wanted.includes('mcp:write') ? 'mcp:read mcp:write' : 'mcp:read'
  back.searchParams.set('code', issueCode(result.client!.id, p.redirect_uri, p.challenge, scope))
  return NextResponse.redirect(back, 303)
}
