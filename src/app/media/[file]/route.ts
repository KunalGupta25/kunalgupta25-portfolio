import { mediaDb } from '@/lib/server/media'

export const dynamic = 'force-dynamic'

/** Public file delivery. Range requests are needed for video and audio seeking. */
export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const meta = mediaDb().prepare('SELECT name, mime, size FROM files WHERE id = ?').get(file) as
    | { name: string; mime: string; size: number }
    | undefined
  if (!meta) return new Response('Not found', { status: 404 })

  const headers: Record<string, string> = {
    'Content-Type': meta.mime,
    'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(meta.name)}`,
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
  }
  let start = 0
  let end = meta.size - 1
  let status = 200
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '')
  if (range && (range[1] || range[2])) {
    start = range[1] ? Number(range[1]) : Math.max(0, meta.size - Number(range[2]))
    if (range[1] && range[2]) end = Math.min(end, Number(range[2]))
    if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${meta.size}` } })
    status = 206
    headers['Content-Range'] = `bytes ${start}-${end}/${meta.size}`
  }
  const row = mediaDb().prepare('SELECT substr(data, ?, ?) AS part FROM files WHERE id = ?').get(start + 1, end - start + 1, file) as
    { part: Uint8Array }
  headers['Content-Length'] = String(row.part.byteLength)
  return new Response(new Uint8Array(row.part), { status, headers })
}
