import { rateLimited } from '@/lib/server/http'
import { oauthError, json, preflight } from '@/lib/server/mcp/http'
import { redirectAllowed, registerClient } from '@/lib/server/mcp/store'

export const dynamic = 'force-dynamic'
export const OPTIONS = preflight

export async function POST(request: Request) {
  if (rateLimited(request, 'oauth-register', 10, 60)) return oauthError('temporarily_unavailable', 'Too many registrations', 429)
  let body: Record<string, unknown> = {}
  try { body = JSON.parse((await request.text()).slice(0, 20_000)) } catch {}
  const uris = Array.isArray(body.redirect_uris) ? body.redirect_uris.filter((u): u is string => typeof u === 'string').slice(0, 5) : []
  if (!uris.length) return oauthError('invalid_redirect_uri', 'redirect_uris is required')
  if (!uris.every(redirectAllowed))
    return oauthError('invalid_redirect_uri', 'That redirect address is not allowed. Set MCP_OAUTH_REDIRECT_HOSTS on the server to allow another host.')
  const name = (typeof body.client_name === 'string' ? body.client_name : 'MCP client').replace(/[^\p{L}\p{N} ._()-]/gu, '').slice(0, 60) || 'MCP client'
  const id = registerClient(name, uris)
  return json({
    client_id: id, client_name: name, redirect_uris: uris, grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'], token_endpoint_auth_method: 'none', client_id_issued_at: Math.floor(Date.now() / 1000),
  }, 201)
}
