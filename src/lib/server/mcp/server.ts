import 'server-only'
import * as admin from '@/app/api/admin/[resource]/route'
import { OPERATIONS, brief, deletesEnabled, search } from './catalog'
import { runSandboxed } from './sandbox'
import { internalKey } from './store'

const VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05']

const INSTRUCTIONS = `Manage Kunal Gupta's portfolio back office: leads, consultation bookings, invoices, availability, webhooks, projects, blog posts, automations and site settings.
Use "search" to find operations and their parameters, then "execute" to run JavaScript that calls them with await api.call(id, args).
Write code that filters and summarises inside execute and returns only what you need. Reads work for every connection. Writes need a connection authorised with read and write access.`

function tools() {
  return [
    {
      name: 'search',
      description: 'Find back-office operations and the exact parameters and allowed values (statuses, time slots, content kinds). Pass keywords such as "invoice paid" or leave empty to list everything.',
      inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Keywords', maxLength: 200 } }, additionalProperties: false },
      annotations: { title: 'Search operations', readOnlyHint: true, openWorldHint: false },
    },
    {
      name: 'upload_media',
      description: 'Upload an image (PNG, JPG, GIF, WebP, AVIF up to 8 MB), PDF, video or mp3 to the media library. Send the file as base64 in "data", or a public https link in "url". Returns the file\'s url (for example /media/abc.png): put it in a project, post, automation or experiment "image" field (or a project "gallery" list) with the execute tool. Needs read and write access.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'File name, for example plexi-cover.png', maxLength: 120 },
          data: { type: 'string', description: 'The file as base64', maxLength: 14_000_000 },
          url: { type: 'string', description: 'Public https link to download instead of sending data', maxLength: 2000 },
        },
        required: ['name'],
        additionalProperties: false,
      },
      annotations: { title: 'Upload media', readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    {
      name: 'execute',
      description: `Run JavaScript in a sandbox. The code is the body of an async function: use await, return a JSON-serialisable value. The only global of note is api.call(operationId, args) which returns the parsed result or throws. Operations: ${brief()}. Example: const leads = await api.call('leads.list'); return leads.filter(l => l.status === 'New').map(l => ({ id: l.id, name: l.name }))`,
      inputSchema: { type: 'object', properties: { code: { type: 'string', description: 'Async function body', maxLength: 32768 } }, required: ['code'], additionalProperties: false },
      annotations: { title: 'Run code', readOnlyHint: false, destructiveHint: deletesEnabled(), openWorldHint: true },
    },
  ]
}

async function perform(id: string, args: unknown, scope: 'read' | 'write'): Promise<unknown> {
  const operation = OPERATIONS.find((o) => o.id === id)
  if (!operation) throw new Error(`Unknown operation "${id}". Use the search tool.`)
  if (operation.risk !== 'read' && scope !== 'write') throw new Error('This connection is read-only. Reconnect and choose "Read and write" to change data.')
  if (operation.risk === 'delete' && !deletesEnabled()) throw new Error('Deleting through MCP is switched off on this server.')
  const input = args && typeof args === 'object' && !Array.isArray(args) ? (args as Record<string, unknown>) : {}
  const headers: Record<string, string> = { 'x-mcp-internal': internalKey(), 'x-mcp-scope': scope, 'content-type': 'application/json' }
  const url = new URL(`http://internal/api/admin/${operation.resource}`)
  let body: string | undefined
  if (operation.method === 'GET' || operation.method === 'DELETE') {
    for (const [k, v] of Object.entries(input)) if (typeof v === 'string' || typeof v === 'number') url.searchParams.set(k, String(v))
  } else body = JSON.stringify(input)
  const request = new Request(url, { method: operation.method, headers, body })
  const context = { params: Promise.resolve({ resource: operation.resource }) }
  const handler = { GET: admin.GET, POST: admin.POST, PATCH: admin.PATCH, DELETE: admin.DELETE }[operation.method]
  const response = await handler(request, context)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(String((data as { error?: string }).error || `Failed (${response.status})`))
  return data
}

const text = (value: unknown, isError = false) => ({
  content: [{ type: 'text', text: (typeof value === 'string' ? value : JSON.stringify(value, null, 1)).slice(0, 100_000) }],
  ...(isError ? { isError: true } : {}),
})

async function callTool(name: string, args: Record<string, unknown>, scope: 'read' | 'write') {
  if (name === 'search') return text(search(typeof args.query === 'string' ? args.query.slice(0, 200) : ''))
  if (name === 'upload_media') {
    try {
      return text(await perform('media.upload', args, scope))
    } catch (error) {
      return text((error as Error).message, true)
    }
  }
  if (name === 'execute') {
    if (typeof args.code !== 'string' || !args.code.trim()) return text('Provide the JavaScript in "code".', true)
    const outcome = await runSandboxed(args.code, (id, a) => perform(id, a, scope))
    if (!outcome.ok) return text({ error: outcome.error, logs: outcome.logs }, true)
    return text({ result: outcome.result, ...(outcome.logs.length ? { logs: outcome.logs } : {}) })
  }
  return null
}

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> }

/** Returns the JSON-RPC response, or null for notifications. */
export async function handleRpc(message: Rpc, scope: 'read' | 'write') {
  const reply = (result: unknown) => ({ jsonrpc: '2.0', id: message.id ?? null, result })
  const error = (code: number, text: string) => ({ jsonrpc: '2.0', id: message.id ?? null, error: { code, message: text } })
  if (!message || message.jsonrpc !== '2.0' || typeof message.method !== 'string') return error(-32600, 'Invalid request')
  if (message.id === undefined) return null
  switch (message.method) {
    case 'initialize': {
      const wanted = String(message.params?.protocolVersion ?? '')
      return reply({
        protocolVersion: VERSIONS.includes(wanted) ? wanted : VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'kunalgupta25-portfolio', version: '1.0.0' },
        instructions: INSTRUCTIONS,
      })
    }
    case 'ping': return reply({})
    case 'tools/list': return reply({ tools: tools() })
    case 'tools/call': {
      const name = String(message.params?.name ?? '')
      const args = (message.params?.arguments && typeof message.params.arguments === 'object' ? message.params.arguments : {}) as Record<string, unknown>
      const result = await callTool(name, args, scope)
      return result ? reply(result) : error(-32602, `Unknown tool: ${name}`)
    }
    default: return error(-32601, 'Method not found')
  }
}
