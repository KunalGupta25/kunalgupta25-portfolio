import 'server-only'
import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

/** Non-text files live in their own database so the main one stays small. */
const globalForMedia = globalThis as unknown as { portfolioMedia?: DatabaseSync }

function open(): DatabaseSync {
  const main = process.env.DATABASE_PATH || 'data/portfolio.db'
  const file = resolve(/* turbopackIgnore: true */ process.cwd(), process.env.MEDIA_DATABASE_PATH || join(dirname(main), 'media.db'))
  mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS files (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, mime TEXT NOT NULL, size INTEGER NOT NULL,
      created TEXT NOT NULL, data BLOB NOT NULL);
  `)
  return db
}

export const mediaDb = () => (globalForMedia.portfolioMedia ??= open())

const MB = 1024 * 1024
export const MAX_UPLOAD = 50 * MB

/** Identifies a file from its first bytes; the name and type sent by the browser are not trusted. */
export function detect(b: Buffer): { ext: string; mime: string; limit: number } | null {
  const text = (from: number, to: number) => b.subarray(from, to).toString('latin1')
  const image = (ext: string, mime: string) => ({ ext, mime, limit: 8 * MB })
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return image('png', 'image/png')
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return image('jpg', 'image/jpeg')
  if (text(0, 4) === 'GIF8') return image('gif', 'image/gif')
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return image('webp', 'image/webp')
  if (text(4, 8) === 'ftyp' && ['avif', 'avis'].includes(text(8, 12))) return image('avif', 'image/avif')
  if (text(4, 8) === 'ftyp') return { ext: 'mp4', mime: 'video/mp4', limit: MAX_UPLOAD }
  if (b.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) return { ext: 'webm', mime: 'video/webm', limit: MAX_UPLOAD }
  if (text(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return { ext: 'mp3', mime: 'audio/mpeg', limit: 20 * MB }
  if (text(0, 5) === '%PDF-') return { ext: 'pdf', mime: 'application/pdf', limit: 10 * MB }
  return null
}

export function saveFile(name: string, data: Buffer, type: { ext: string; mime: string }) {
  const id = `${randomBytes(16).toString('hex')}.${type.ext}`
  mediaDb().prepare('INSERT INTO files (id, name, mime, size, created, data) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, name, type.mime, data.length, new Date().toISOString(), data)
  return { id, url: `/media/${id}` }
}

const isPrivateIp = (ip: string) =>
  /^(10\.|127\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(ip) ||
  ip === '::1' || /^(fc|fd|fe80)/i.test(ip) || /^::ffff:/i.test(ip)

/** Downloads a public https file for the MCP uploader. Private and internal addresses are refused. */
async function download(link: string): Promise<Buffer> {
  const url = new URL(link)
  if (url.protocol !== 'https:' || url.port) throw new Error('The link must start with https://')
  const { lookup } = await import('node:dns/promises')
  const addresses = await lookup(url.hostname, { all: true })
  if (!addresses.length || addresses.some((a) => isPrivateIp(a.address))) throw new Error('That address is not allowed.')
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20_000) })
  if (!response.ok) throw new Error(`The link answered with status ${response.status}.`)
  const length = Number(response.headers.get('content-length'))
  if (length > MAX_UPLOAD) throw new Error('Files can be up to 50 MB.')
  const data = Buffer.from(await response.arrayBuffer())
  if (data.length > MAX_UPLOAD) throw new Error('Files can be up to 50 MB.')
  return data
}

/** Stores a file sent as base64 (`data`) or fetched from a public https link (`url`). */
export async function importMedia(body: Record<string, unknown>): Promise<{ id: string; url: string; name: string }> {
  let data: Buffer
  if (typeof body.url === 'string' && body.url) data = await download(body.url)
  else if (typeof body.data === 'string' && body.data) {
    const base64 = body.data.replace(/^data:[^;]*;base64,/, '').replace(/\s+/g, '')
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(base64)) throw new Error('"data" must be base64 text.')
    data = Buffer.from(base64, 'base64')
  } else throw new Error('Send either "data" (base64) or "url" (https link).')
  const type = detect(data)
  if (!type) throw new Error('Use a PNG, JPG, GIF, WebP, AVIF, MP4, WebM, MP3 or PDF file.')
  if (data.length > type.limit) throw new Error(`This kind of file can be up to ${type.limit / 1024 / 1024} MB.`)
  const name = String(body.name ?? '').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().slice(-120) || `file.${type.ext}`
  return { ...saveFile(name, data, type), name }
}
