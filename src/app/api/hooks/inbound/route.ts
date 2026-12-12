import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { db } from '@/lib/server/db'
import { fail, readJson, str } from '@/lib/server/http'
import { bookingData } from '@/lib/server/hooks'
import { BOOKING_STATUSES, INVOICE_STATUSES, LEAD_STATUSES } from '@/lib/site-types'

export const dynamic = 'force-dynamic'

/**
 * Lets n8n (or anything else) write back into the admin. Send `Authorization: Bearer <INBOUND_WEBHOOK_KEY>` and
 * { "action": "lead.update" | "booking.update" | "invoice.update", "id": 12, "status": "...", "note": "..." }.
 * "note" is appended to the lead's notes or the booking's private note, which is how a reply gets recorded.
 */
export async function POST(request: Request) {
  const key = process.env.INBOUND_WEBHOOK_KEY || ''
  if (!key) return fail('Inbound webhooks are off. Set INBOUND_WEBHOOK_KEY in the environment.', 503)
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const a = Buffer.from(given)
  const b = Buffer.from(key)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return fail('Unauthorised', 401)
  const body = await readJson(request)
  // Confirmed calls starting within the next `hours` that have not been reminded yet (used by the reminder workflow).
  if (body?.action === 'bookings.upcoming') {
    const hours = Math.min(168, Math.max(1, Number(body.hours) || 24))
    const horizon = Date.now() + hours * 3_600_000
    const rows = db().prepare("SELECT * FROM bookings WHERE status = 'Confirmed' AND reminded = 0").all() as Record<string, unknown>[]
    const due = rows.map((b) => bookingData(b).booking).filter((b) => {
      const start = Date.parse(b.startsAt)
      return start > Date.now() && start <= horizon
    })
    return NextResponse.json({ bookings: due })
  }
  const id = Number(body?.id)
  if (!body || !Number.isInteger(id)) return fail('Send a numeric id.')
  const status = str(body.status, 20)
  const note = str(body.note, 2000)
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ')
  const append = (column: string, table: string) =>
    db().prepare(`UPDATE ${table} SET ${column} = CASE WHEN ${column} = '' THEN ? ELSE ${column} || char(10) || ? END WHERE id = ?`)
      .run(`[${stamp}] ${note}`, `[${stamp}] ${note}`, id)
  if (body.action === 'booking.reminded') {
    db().prepare('UPDATE bookings SET reminded = 1 WHERE id = ?').run(id)
    return NextResponse.json({ ok: true })
  }
  const table = { 'lead.update': 'leads', 'booking.update': 'bookings', 'invoice.update': 'invoices' }[str(body.action, 20)]
  if (!table) return fail('Unknown action.')
  const allowed = { leads: LEAD_STATUSES, bookings: BOOKING_STATUSES, invoices: INVOICE_STATUSES }[table]!
  if (status && !allowed.includes(status)) return fail('Unknown status.')
  const exists = db().prepare(`SELECT 1 FROM ${table} WHERE id = ?`).get(id)
  if (!exists) return fail('Not found', 404)
  if (status) db().prepare(`UPDATE ${table} SET status = ? WHERE id = ?`).run(status, id)
  if (note) {
    if (table === 'leads') append('notes', 'leads')
    else if (table === 'bookings') append('adminNote', 'bookings')
    else append('notes', 'invoices')
  }
  if (table === 'leads') db().prepare('UPDATE leads SET updated = ? WHERE id = ?').run(new Date().toISOString(), id)
  return NextResponse.json({ ok: true })
}
