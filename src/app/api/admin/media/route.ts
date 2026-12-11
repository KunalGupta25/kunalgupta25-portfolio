import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/server/auth'
import { db } from '@/lib/server/db'
import { fail, sameOrigin } from '@/lib/server/http'
import { detect, MAX_UPLOAD, mediaDb, saveFile } from '@/lib/server/media'

export const dynamic = 'force-dynamic'

async function guard(request: Request) {
  if (!(await isAdmin())) return fail('Please sign in.', 401)
  if (request.method !== 'GET' && !sameOrigin(request)) return fail('Cross-site request blocked', 403)
  return null
}

export async function GET(request: Request) {
  const denied = await guard(request)
  if (denied) return denied
  const rows = mediaDb().prepare('SELECT id, name, mime, size, created FROM files ORDER BY created DESC').all() as { id: string }[]
  return NextResponse.json(rows.map((r) => ({ ...r, url: `/media/${r.id}` })))
}

export async function POST(request: Request) {
  const denied = await guard(request)
  if (denied) return denied
  const length = Number(request.headers.get('content-length'))
  if (!length || length > MAX_UPLOAD + 100_000) return fail('Files can be up to 50 MB.', 413)
  const file = (await request.formData().catch(() => null))?.get('file')
  if (!(file instanceof File) || !file.size) return fail('Choose a file to upload.')
  const data = Buffer.from(await file.arrayBuffer())
  const type = detect(data)
  if (!type) return fail('Use a PNG, JPG, GIF, WebP, AVIF, MP4, WebM, MP3 or PDF file.', 415)
  if (data.length > type.limit) return fail(`This kind of file can be up to ${type.limit / 1024 / 1024} MB.`, 413)
  const name = file.name.replace(/[^\p{L}\p{N} ._-]+/gu, '').slice(-120) || `file.${type.ext}`
  return NextResponse.json(saveFile(name, data, type), { status: 201 })
}

export async function PATCH(request: Request) {
  const denied = await guard(request)
  if (denied) return denied
  const body = (await request.json().catch(() => null)) as { id?: unknown; name?: unknown } | null
  const id = typeof body?.id === 'string' ? body.id : ''
  if (!/^[a-f0-9]{32}\.[a-z0-9]{3,4}$/.test(id)) return fail('Not found', 404)
  const name = String(body?.name ?? '').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().slice(0, 120)
  if (!name) return fail('Type a name for the file.')
  const result = mediaDb().prepare('UPDATE files SET name = ? WHERE id = ?').run(name, id)
  return result.changes ? NextResponse.json({ ok: true, name }) : fail('Not found', 404)
}

export async function DELETE(request: Request) {
  const denied = await guard(request)
  if (denied) return denied
  const id = new URL(request.url).searchParams.get('id') || ''
  if (!/^[a-f0-9]{32}\.[a-z0-9]{3,4}$/.test(id)) return fail('Not found', 404)
  // Refuse to break pages that still show the file.
  const used = db().prepare(
    "SELECT json_extract(data, '$.title') AS title FROM content WHERE instr(data, ?) > 0 UNION ALL SELECT 'Site Settings' FROM meta WHERE key = 'settings' AND instr(value, ?) > 0",
  ).all(id, id) as { title: string }[]
  if (used.length) return fail(`Still used by: ${used.map((u) => u.title).join(', ')}. Remove it there first.`, 409)
  const result = mediaDb().prepare('DELETE FROM files WHERE id = ?').run(id)
  return result.changes ? NextResponse.json({ ok: true }) : fail('Not found', 404)
}
