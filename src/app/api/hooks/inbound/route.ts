import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { db } from '@/lib/server/db'
import { fail, readJson, str } from '@/lib/server/http'
import { bookingData, emit, publicData } from '@/lib/server/hooks'
import { todayIST } from '@/lib/site-types'
import { BOOKING_STATUSES, INVOICE_STATUSES, LEAD_STATUSES } from '@/lib/site-types'

export const dynamic = 'force-dynamic'

const DAY = 86_400_000
const dayDiff = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)
const invoiceRows = () => db().prepare("SELECT id, number, client, email, service, amount, due, status, token, reminders, lastReminded FROM invoices WHERE status = 'Pending' AND due <> ''").all() as Record<string, any>[]
const withDays = (i: Record<string, any>, today: string) => ({ ...i, daysOverdue: dayDiff(i.due, today) })
/** Actions that only read. INBOUND_WEBHOOK_READ_KEY is limited to these. */
const READ_ACTIONS = ['bookings.upcoming', 'bookings.finished', 'invoices.overdue', 'digest']
const sameKey = (given: string, key: string) => {
  const a = Buffer.from(given)
  const b = Buffer.from(key)
  return Boolean(key) && a.length === b.length && timingSafeEqual(a, b)
}
const bookingView = (b: Record<string, unknown>) => publicData({ booking: bookingData(b).booking }).booking as ReturnType<typeof bookingData>['booking']
const confirmedBookings = () => (db().prepare("SELECT * FROM bookings WHERE status = 'Confirmed'").all() as Record<string, unknown>[]).map((b) => ({ ...bookingView(b), followed: b.followed, reminded: b.reminded }))

/**
 * Lets n8n (or anything else) write back into the admin. Send `Authorization: Bearer <INBOUND_WEBHOOK_KEY>` and
 * { "action": "lead.update" | "booking.update" | "invoice.update", "id": 12, "status": "...", "note": "..." }.
 * "note" is appended to the lead's notes or the booking's private note, which is how a reply gets recorded.
 */
export async function POST(request: Request) {
  const key = process.env.INBOUND_WEBHOOK_KEY || ''
  const readKey = process.env.INBOUND_WEBHOOK_READ_KEY || ''
  if (!key && !readKey) return fail('Inbound webhooks are off. Set INBOUND_WEBHOOK_KEY in the environment.', 503)
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const full = sameKey(given, key)
  if (!full && !sameKey(given, readKey)) return fail('Unauthorised', 401)
  const body = await readJson(request)
  if (!full && !READ_ACTIONS.includes(str(body?.action, 30))) return fail('This key is read-only.', 403)
  // Confirmed calls starting within the next `hours` that have not been reminded yet (used by the reminder workflow).
  if (body?.action === 'bookings.upcoming') {
    const hours = Math.min(168, Math.max(1, Number(body.hours) || 24))
    const horizon = Date.now() + hours * 3_600_000
    const rows = db().prepare("SELECT * FROM bookings WHERE status = 'Confirmed' AND reminded = 0").all() as Record<string, unknown>[]
    const due = rows.map(bookingView).filter((b) => {
      const start = Date.parse(b.startsAt)
      return start > Date.now() && start <= horizon
    })
    return NextResponse.json({ bookings: due })
  }
  const today = todayIST()
  // Pending invoices past their due date that should get a payment reminder: at most 3, a week apart.
  if (body?.action === 'invoices.overdue') {
    const weekAgo = new Date(Date.now() - 7 * DAY).toISOString()
    const due = invoiceRows().filter((i) => i.due < today && i.email && i.reminders < 3 && (!i.lastReminded || i.lastReminded <= weekAgo))
    return NextResponse.json({ invoices: due.map((i) => withDays(i, today)) })
  }
  // Confirmed calls that ended in the last 3 days and have not had a follow-up email yet.
  if (body?.action === 'bookings.finished') {
    const done = confirmedBookings().filter((b) => !b.followed && Date.parse(b.endsAt) < Date.now() && Date.parse(b.endsAt) > Date.now() - 3 * DAY)
    return NextResponse.json({ bookings: done })
  }
  // One summary of everything that needs attention, for the daily digest email.
  if (body?.action === 'digest') {
    const calls = confirmedBookings().filter((b) => Date.parse(b.endsAt) > Date.now() && Date.parse(b.startsAt) < Date.now() + 2 * DAY)
    const waiting = (db().prepare("SELECT id, name, email, type, date, time, created FROM bookings WHERE status = 'Pending' AND date >= ? ORDER BY date, time").all(today)) as Record<string, any>[]
    const staleBefore = new Date(Date.now() - 2 * DAY).toISOString()
    const leads = (db().prepare("SELECT id, name, email, source, service, created FROM leads WHERE status = 'New' AND created < ? ORDER BY created").all(staleBefore)) as Record<string, any>[]
    const unpaid = invoiceRows()
    return NextResponse.json({
      today,
      upcomingCalls: calls,
      pendingBookings: waiting,
      untouchedLeads: leads,
      overdueInvoices: unpaid.filter((i) => i.due < today).map((i) => withDays(i, today)),
      dueSoonInvoices: unpaid.filter((i) => i.due >= today && dayDiff(today, i.due) <= 3),
    })
  }
  const id = Number(body?.id)
  if (!body || !Number.isInteger(id)) return fail('Send a numeric id.')
  const status = str(body.status, 20)
  const note = str(body.note, 2000)
  const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ')
  const append = (column: string, table: string) =>
    db().prepare(`UPDATE ${table} SET ${column} = CASE WHEN ${column} = '' THEN ? ELSE ${column} || char(10) || ? END WHERE id = ?`)
      .run(`[${stamp}] ${note}`, `[${stamp}] ${note}`, id)
  if (body.action === 'booking.followed') {
    db().prepare('UPDATE bookings SET followed = 1 WHERE id = ?').run(id)
    return NextResponse.json({ ok: true })
  }
  if (body.action === 'invoice.reminded') {
    db().prepare('UPDATE invoices SET reminders = reminders + 1, lastReminded = ? WHERE id = ?').run(new Date().toISOString(), id)
    return NextResponse.json({ ok: true })
  }
  if (body.action === 'booking.reminded') {
    db().prepare('UPDATE bookings SET reminded = 1 WHERE id = ?').run(id)
    return NextResponse.json({ ok: true })
  }
  const table = { 'lead.update': 'leads', 'booking.update': 'bookings', 'invoice.update': 'invoices' }[str(body.action, 20)]
  if (!table) return fail('Unknown action.')
  const allowed = { leads: LEAD_STATUSES, bookings: BOOKING_STATUSES, invoices: INVOICE_STATUSES }[table]!
  if (status && !allowed.includes(status)) return fail('Unknown status.')
  const before = db().prepare(`SELECT status FROM ${table} WHERE id = ?`).get(id) as { status: string } | undefined
  if (!before) return fail('Not found', 404)
  if (status) {
    try {
      db().prepare(`UPDATE ${table} SET status = ? WHERE id = ?`).run(status, id)
    } catch (error) {
      // Reactivating a cancelled booking whose slot has since been taken.
      if (String(error).includes('UNIQUE')) return fail('Another booking already holds that slot.', 409)
      throw error
    }
  }
  if (note) {
    if (table === 'leads') append('notes', 'leads')
    else if (table === 'bookings') append('adminNote', 'bookings')
    else append('notes', 'invoices')
  }
  if (table === 'leads') db().prepare('UPDATE leads SET updated = ? WHERE id = ?').run(new Date().toISOString(), id)
  // Only a real status change fires events, so a workflow that writes notes back cannot loop.
  if (status && status !== before.status) {
    const row = db().prepare(`SELECT * FROM ${table} WHERE id = ?`).get(id) as Record<string, unknown>
    if (table === 'bookings') emit('booking.updated', { ...bookingData(row), previousStatus: before.status, previousDate: row.date, previousTime: row.time })
    else if (table === 'leads') emit('lead.updated', { lead: row, previousStatus: before.status })
    else if (status === 'Paid') emit('invoice.paid', { invoice: row })
  }
  return NextResponse.json({ ok: true })
}
