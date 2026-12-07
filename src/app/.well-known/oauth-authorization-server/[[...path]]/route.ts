import { json, preflight } from '@/lib/server/mcp/http'
import { publicBase } from '@/lib/server/mcp/store'

export const dynamic = 'force-dynamic'
export const OPTIONS = preflight
export async function GET(request: Request) {
  const base = publicBase(request)
  return json({
    issuer: base,
    authorization_endpoint: `${base}/oauth/authorize`,
    token_endpoint: `${base}/oauth/token`,
    registration_endpoint: `${base}/oauth/register`,
    revocation_endpoint: `${base}/oauth/revoke`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code', 'refresh_token'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: ['mcp:read', 'mcp:write'],
  })
}
