import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { db } from '../db'
import { credentialStamp } from '../auth'

export const SCOPES = ['mcp:read', 'mcp:write'] as const
export const ACCESS_TTL = 60 * 60
const REFRESH_TTL = 60 * 60 * 24 * 30
const CODE_TTL = 120
const MAX_CLIENTS = 200

const sha = (v: string) => createHash('sha256').update(v).digest('hex')
const now = () => Math.floor(Date.now() / 1000)
const secret = () => randomBytes(32).toString('base64url')

/** Hosts that may receive authorization codes. Extend with MCP_OAUTH_REDIRECT_HOSTS (comma separated). */
export function allowedHosts(): string[] {
  const extra = (process.env.MCP_OAUTH_REDIRECT_HOSTS || '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean)
  return ['claude.ai', 'claude.com', 'chatgpt.com', 'openai.com', ...extra]
}

export function redirectAllowed(uri: string): boolean {
  let url: URL
  try { url = new URL(uri) } catch { return false }
  if (url.hash || url.username || url.password) return false
  const host = url.hostname.toLowerCase()
  if (url.protocol === 'http:') return host === 'localhost' || host === '127.0.0.1' || host === '[::1]'
  if (url.protocol !== 'https:') return false
  return allowedHosts().some((h) => host === h || host.endsWith(`.${h}`))
}

export function registerClient(name: string, redirectUris: string[]): string {
  const count = (db().prepare('SELECT COUNT(*) AS n FROM oauth_clients').get() as { n: number }).n
  if (count >= MAX_CLIENTS) {
    // Drop the oldest clients that hold no live token.
    db().prepare(`DELETE FROM oauth_clients WHERE id IN (SELECT id FROM oauth_clients WHERE id NOT IN
      (SELECT client_id FROM oauth_tokens WHERE expires > ?) ORDER BY created LIMIT 50)`).run(now())
  }
  const id = `mcp_${randomBytes(16).toString('base64url')}`
  db().prepare('INSERT INTO oauth_clients (id, name, redirect_uris, created) VALUES (?, ?, ?, ?)').run(id, name, JSON.stringify(redirectUris), now())
  return id
}

export function getClient(id: string): { id: string; name: string; redirects: string[] } | null {
  const row = db().prepare('SELECT id, name, redirect_uris FROM oauth_clients WHERE id = ?').get(id) as { id: string; name: string; redirect_uris: string } | undefined
  return row ? { id: row.id, name: row.name, redirects: JSON.parse(row.redirect_uris) } : null
}

export function issueCode(clientId: string, redirectUri: string, challenge: string, scope: string): string {
  const code = secret()
  db().prepare('DELETE FROM oauth_codes WHERE expires < ?').run(now())
  db().prepare('INSERT INTO oauth_codes (hash, client_id, redirect_uri, challenge, scope, expires, credential) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run(sha(code), clientId, redirectUri, challenge, scope, now() + CODE_TTL, credentialStamp())
  return code
}

/** Codes are single use: reading one deletes it. */
export function takeCode(code: string) {
  const row = db().prepare('SELECT * FROM oauth_codes WHERE hash = ?').get(sha(code)) as
    | { client_id: string; redirect_uri: string; challenge: string; scope: string; expires: number; credential: string } | undefined
  db().prepare('DELETE FROM oauth_codes WHERE hash = ?').run(sha(code))
  if (!row || row.expires < now() || row.credential !== credentialStamp()) return null
  return row
}

export function issueTokens(clientId: string, scope: string) {
  const access = secret()
  const refresh = secret()
  const stamp = credentialStamp()
  db().prepare('DELETE FROM oauth_tokens WHERE expires < ?').run(now())
  const insert = db().prepare('INSERT INTO oauth_tokens (hash, kind, client_id, scope, expires, credential, created) VALUES (?, ?, ?, ?, ?, ?, ?)')
  insert.run(sha(access), 'access', clientId, scope, now() + ACCESS_TTL, stamp, now())
  insert.run(sha(refresh), 'refresh', clientId, scope, now() + REFRESH_TTL, stamp, now())
  return { access_token: access, token_type: 'Bearer', expires_in: ACCESS_TTL, refresh_token: refresh, scope }
}

export function takeRefresh(token: string, clientId: string) {
  const row = db().prepare("SELECT client_id, scope, expires, credential FROM oauth_tokens WHERE hash = ? AND kind = 'refresh'").get(sha(token)) as
    | { client_id: string; scope: string; expires: number; credential: string } | undefined
  db().prepare('DELETE FROM oauth_tokens WHERE hash = ?').run(sha(token))
  if (!row || row.client_id !== clientId || row.expires < now() || row.credential !== credentialStamp()) return null
  return row
}

export function revoke(token: string) {
  db().prepare('DELETE FROM oauth_tokens WHERE hash = ?').run(sha(token))
}

/** The scope of a valid access token, or null. */
export function verifyAccess(token: string): 'read' | 'write' | null {
  if (!token) return null
  const row = db().prepare("SELECT scope FROM oauth_tokens WHERE hash = ? AND kind = 'access' AND expires > ? AND credential = ?")
    .get(sha(token), now(), credentialStamp()) as { scope: string } | undefined
  if (!row) return null
  return row.scope.split(' ').includes('mcp:write') ? 'write' : 'read'
}

export const pkceOk = (verifier: string, challenge: string) =>
  /^[A-Za-z0-9._~-]{43,128}$/.test(verifier) && createHash('sha256').update(verifier).digest('base64url') === challenge

export function publicBase(request: Request): string {
  const fixed = (process.env.MCP_PUBLIC_URL || '').trim().replace(/\/+$/, '')
  if (fixed) return fixed
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim() || new URL(request.url).protocol.replace(':', '')
  return `${proto}://${host}`
}

/** Header pair that only this process knows, so the MCP bridge can call the admin API without cookies. */
const g = globalThis as unknown as { mcpInternal?: string }
export const internalKey = () => (g.mcpInternal ??= randomBytes(24).toString('hex'))
