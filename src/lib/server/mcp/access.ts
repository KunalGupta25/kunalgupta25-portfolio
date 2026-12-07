import 'server-only'
import { internalKey } from './store'

/** Scope granted to a request that the MCP bridge made inside this process, otherwise null. */
export function bridgeScope(request: Request): 'read' | 'write' | null {
  if (request.headers.get('x-mcp-internal') !== internalKey()) return null
  return request.headers.get('x-mcp-scope') === 'write' ? 'write' : 'read'
}
