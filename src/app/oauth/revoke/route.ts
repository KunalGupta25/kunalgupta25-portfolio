import { formOrJson, json, preflight } from '@/lib/server/mcp/http'
import { revoke } from '@/lib/server/mcp/store'

export const dynamic = 'force-dynamic'
export const OPTIONS = preflight
export async function POST(request: Request) {
  const form = await formOrJson(request)
  if (form.token) revoke(form.token)
  return json({})
}
