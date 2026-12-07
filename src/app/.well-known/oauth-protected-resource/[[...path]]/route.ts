import { json, preflight } from '@/lib/server/mcp/http'
import { publicBase } from '@/lib/server/mcp/store'

export const dynamic = 'force-dynamic'
export const OPTIONS = preflight
export async function GET(request: Request) {
  const base = publicBase(request)
  return json({
    resource: `${base}/mcp`,
    authorization_servers: [base],
    scopes_supported: ['mcp:read', 'mcp:write'],
    bearer_methods_supported: ['header'],
    resource_name: 'Kunal Gupta portfolio back office',
  })
}
