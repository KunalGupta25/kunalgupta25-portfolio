import { rateLimited } from '@/lib/server/http'
import { formOrJson, oauthError, json, preflight } from '@/lib/server/mcp/http'
import { getClient, issueTokens, pkceOk, takeCode, takeRefresh } from '@/lib/server/mcp/store'

export const dynamic = 'force-dynamic'
export const OPTIONS = preflight

export async function POST(request: Request) {
  if (rateLimited(request, 'oauth-token', 120, 600)) return oauthError('temporarily_unavailable', 'Too many requests', 429)
  const form = await formOrJson(request)
  const client = getClient(form.client_id || '')
  if (!client) return oauthError('invalid_client', 'Unknown client', 401)
  if (form.grant_type === 'authorization_code') {
    const code = takeCode(form.code || '')
    if (!code || code.client_id !== client.id || code.redirect_uri !== form.redirect_uri || !pkceOk(form.code_verifier || '', code.challenge))
      return oauthError('invalid_grant', 'The code is invalid or expired')
    return json(issueTokens(client.id, code.scope))
  }
  if (form.grant_type === 'refresh_token') {
    const old = takeRefresh(form.refresh_token || '', client.id)
    if (!old) return oauthError('invalid_grant', 'The refresh token is invalid or expired')
    return json(issueTokens(client.id, old.scope))
  }
  return oauthError('unsupported_grant_type', 'Unsupported grant type')
}
