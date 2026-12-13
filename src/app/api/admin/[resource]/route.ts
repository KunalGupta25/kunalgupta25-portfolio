import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/server/auth'
import { bridgeScope } from '@/lib/server/mcp/access'
import { db } from '@/lib/server/db'
import { getSettings } from '@/lib/server/site'
import { fail, isEmail, readJson, sameOrigin, str } from '@/lib/server/http'
import { cleanPhone } from '@/lib/server/contact'
import { bookingData, deliver, drainOutbox, emit, isAllowedUrl } from '@/lib/server/hooks'
import { importMedia, mediaDb } from '@/lib/server/media'
import { slotState, validDate } from '@/lib/server/availability'
import { normaliseContent, normaliseSettings, CONTENT_KINDS } from '@/lib/server/validate'
import { BOOKING_SLOTS, BOOKING_STATUSES, CALL_TYPE_VALUES, INVOICE_STATUSES, LEAD_STATUSES, WEBHOOK_EVENTS } from '@/lib/site-types'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ resource: string }> }

const money = (value: unknown) => {
  const n = Number(String(value ?? '').replace(/[,₹\s]/g, ''))
  return Number.isSafeInteger(n) && n >= 0 ? n : null
}
const phoneOrBlank = (value: unknown): string | null => (str(value) ? cleanPhone(value) : '')

/** Reads invoice line items and works out the total, tax included. */
function invoiceTotals(body: Record<string, unknown>) {
  const taxRate = Math.min(100, Math.max(0, Number(body.taxRate) || 0))
  const list = Array.isArray(body.items) ? body.items : []
  const items = list.slice(0, 30).map((i: Record<string, unknown>) => ({
    description: str(i?.description, 300), qty: Math.max(0, Number(i?.qty) || 0), rate: Math.max(0, Number(i?.rate) || 0),
  })).filter((i) => i.description || i.rate)
  if (items.length) {
    const subtotal = items.reduce((sum, i) => sum + i.qty * i.rate, 0)
    return { items, taxRate, amount: Math.round(subtotal * (1 + taxRate / 100)) }
  }
  return { items, taxRate, amount: money(body.amount) }
}
const ok = (data: unknown = { ok: true }) => NextResponse.json(data)

function recentActivity() {
  const query = (sql: string) => db().prepare(sql).all() as Record<string, string | number>[]
  const seeded = (db().prepare("SELECT value FROM meta WHERE key = 'seeded'").get() as { value: string }).value
  const content = db().prepare('SELECT kind, data, updated FROM content WHERE updated > ? ORDER BY updated DESC LIMIT 5')
    .all(seeded) as { kind: string; data: string; updated: string }[]
  const label: Record<string, string> = { project: 'Project', post: 'Blog post', automation: 'Automation', experiment: 'AI Lab experiment' }
  return [
    ...query('SELECT id, name, company, created FROM leads ORDER BY id DESC LIMIT 5').map((l) => ({
      id: `l${l.id}`, text: `New lead added — ${l.name}${l.company ? ` (${l.company})` : ''}`, at: String(l.created) })),
    ...query('SELECT id, name, date, time, created FROM bookings ORDER BY id DESC LIMIT 5').map((b) => ({
      id: `b${b.id}`, text: `Booking requested — ${b.name}, ${b.date}, ${b.time}`, at: String(b.created) })),
    ...query("SELECT id, number, client, status, created FROM invoices WHERE created <> '' ORDER BY id DESC LIMIT 5").map((i) => ({
      id: `i${i.id}`, text: `Invoice ${i.number} recorded — ${i.client} (${i.status})`, at: String(i.created) })),
    ...content.map((c, n) => ({ id: `c${n}`, text: `${label[c.kind]} updated — ${JSON.parse(c.data).title}`, at: c.updated })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
}

/** Test data shaped like the real payload of each event, so field mappings can be built from it. */
function sampleEvent(event: string): Record<string, unknown> {
  const client = { name: 'Test Client', email: 'test@example.com', phone: '+919876543210' }
  const today = new Date().toISOString().slice(0, 10)
  if (event.startsWith('booking')) {
    const date = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10)
    const booking = bookingData({ id: 0, ...client, whatsapp: client.phone, bestTime: 'Evening (4 – 8 PM)', type: 'project-discussion',
      date, time: '10:00 AM', notes: 'Test event from the admin panel', status: 'Pending' })
    return event === 'booking.updated' ? { ...booking, previousStatus: 'Pending', previousDate: date, previousTime: '10:00 AM' } : booking
  }
  if (event.startsWith('invoice'))
    return { invoice: { id: 0, number: 'TEST-001', client: client.name, email: client.email, address: '', service: 'Test service', amount: 1000,
      items: JSON.stringify([{ description: 'Test service', qty: 1, rate: 1000 }]), taxRate: 0, notes: 'Test event from the admin panel',
      status: event === 'invoice.paid' ? 'Paid' : 'Pending', issued: today, due: today, created: new Date().toISOString(), token: 'test-token' } }
  const lead = { id: 0, source: event === 'brief.created' ? 'brief' : 'contact', ...client, company: '', service: 'Test service', message: 'Test event from the admin panel', status: 'New' }
  return event === 'lead.updated' ? { lead, previousStatus: 'New' } : { lead }
}

async function guard(request: Request) {
  const bridge = bridgeScope(request)
  if (bridge) return request.method !== 'GET' && bridge !== 'write' ? fail('This connection is read-only.', 403) : null
  if (!(await isAdmin())) return fail('Please sign in.', 401)
  if (request.method !== 'GET' && !sameOrigin(request)) return fail('Cross-site request blocked', 403)
  return null
}

export async function GET(request: Request, { params }: Context) {
  const denied = await guard(request)
  if (denied) return denied
  const { resource } = await params
  const all = (sql: string) => db().prepare(sql).all()
  if (resource === 'leads') return ok(all('SELECT * FROM leads ORDER BY id DESC'))
  if (resource === 'bookings') return ok(all('SELECT * FROM bookings ORDER BY date DESC, id DESC'))
  if (resource === 'invoices') return ok(all('SELECT * FROM invoices ORDER BY issued DESC, id DESC'))
  if (resource === 'settings') return ok(getSettings())
  if (resource === 'media')
    return ok((mediaDb().prepare('SELECT id, name, mime, size, created FROM files ORDER BY created DESC').all() as { id: string }[]).map((f) => ({ ...f, url: `/media/${f.id}` })))
  if (resource === 'blocks') return ok(all('SELECT * FROM blocks ORDER BY date = \'\', date, weekday, time'))
  if (resource === 'webhooks')
    return ok((all('SELECT * FROM webhooks ORDER BY id') as Record<string, unknown>[]).map(({ secret, ...hook }) => ({ ...hook, hasSecret: Boolean(secret) })))
  if (resource === 'webhook-log') return ok(all('SELECT * FROM webhook_log ORDER BY id DESC LIMIT 40'))
  if (resource === 'activity') return ok(recentActivity())
  if (resource === 'content') {
    const kind = new URL(request.url).searchParams.get('kind') || ''
    if (!CONTENT_KINDS.includes(kind)) return fail('Unknown content type')
    const rows = db()
      .prepare('SELECT slug, data, published, sort, updated FROM content WHERE kind = ? ORDER BY sort, slug')
      .all(kind) as { slug: string; data: string; published: number; sort: number; updated: string }[]
    const views = db().prepare('SELECT count FROM views WHERE slug = ?')
    const hook = db().prepare('SELECT url, runs, last_run FROM automation_hooks WHERE slug = ?')
    return ok(rows.map((r) => ({
      ...r,
      data: JSON.parse(r.data),
      published: Boolean(r.published),
      ...(kind === 'post' ? { views: (views.get(r.slug) as { count: number } | undefined)?.count ?? 0 } : {}),
      ...(kind === 'automation' ? { hook: hook.get(r.slug) ?? { url: '', runs: 0, last_run: '' } } : {}),
    })))
  }
  return fail('Not found', 404)
}

export async function POST(request: Request, { params }: Context) {
  const denied = await guard(request)
  if (denied) return denied
  const { resource } = await params
  const body = await readJson(request, resource === 'media' ? 15_000_000 : undefined)
  if (!body) return fail('Invalid request')

  if (resource === 'leads') {
    const name = str(body.name, 100)
    if (!name) return fail('Name is required.')
    const phone = phoneOrBlank(body.phone)
    const whatsapp = phoneOrBlank(body.whatsapp)
    if (phone === null || whatsapp === null) return fail('Phone numbers need the country code, for example +91 98765 43210.')
    db().prepare(
      "INSERT INTO leads (source, name, email, phone, whatsapp, bestTime, company, service, message, notes, value, status, created) VALUES ('manual', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(name, str(body.email), phone, whatsapp, str(body.bestTime, 60), str(body.company, 150), str(body.service, 100), str(body.message, 6000),
      str(body.notes, 4000), body.value ? money(body.value) : null,
      LEAD_STATUSES.includes(str(body.status, 20)) ? str(body.status, 20) : 'New', new Date().toISOString())
    return ok()
  }

  if (resource === 'invoices') {
    const number = str(body.number, 40)
    const client = str(body.client, 150)
    const totals = invoiceTotals(body)
    if (!number || !client || !totals.amount) return fail('Invoice number, client and amount are required.')
    if (str(body.email) && !isEmail(str(body.email))) return fail('Enter a valid client email.')
    const status = INVOICE_STATUSES.includes(str(body.status, 20)) ? str(body.status, 20) : 'Pending'
    let id: number
    try {
      id = Number(db().prepare(
        'INSERT INTO invoices (number, client, email, address, service, amount, items, taxRate, notes, status, issued, due, created, token) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, lower(hex(randomblob(16))))',
      ).run(number, client, str(body.email), str(body.address, 400), str(body.service, 150), totals.amount, JSON.stringify(totals.items),
        totals.taxRate, str(body.notes, 1500), status, str(body.issued, 10) || new Date().toISOString().slice(0, 10), str(body.due, 10),
        new Date().toISOString()).lastInsertRowid)
    } catch (error) {
      if (String(error).includes('UNIQUE')) return fail('That invoice number already exists.', 409)
      throw error
    }
    emit('invoice.created', { invoice: db().prepare('SELECT * FROM invoices WHERE id = ?').get(id) })
    return ok()
  }

  if (resource === 'blocks') {
    const date = str(body.date, 10)
    const weekday = body.weekday === '' || body.weekday == null ? -1 : Number(body.weekday)
    const time = str(body.time, 20)
    if (date ? !validDate(date) : !(Number.isInteger(weekday) && weekday >= 0 && weekday <= 6)) return fail('Pick a date or a weekday to block.')
    if (time && !BOOKING_SLOTS.includes(time)) return fail('Unknown time slot.')
    db().prepare('INSERT INTO blocks (date, weekday, time, note) VALUES (?, ?, ?, ?)').run(date, date ? -1 : weekday, time, str(body.note, 120))
    return ok()
  }

  if (resource === 'webhooks') {
    const id = Number(body.id) || 0
    const name = str(body.name, 80)
    const event = str(body.event, 40)
    const url = str(body.url, 600)
    if (!name) return fail('Give the webhook a name.')
    if (!WEBHOOK_EVENTS.some((e) => e.value === event)) return fail('Choose which event triggers it.')
    if (!isAllowedUrl(url)) return fail('Use an https:// URL. Plain http:// is only allowed for a local or private-network n8n.')
    const enabled = body.enabled === false ? 0 : 1
    if (id) {
      // A blank secret keeps the stored one; send clearSecret to remove it.
      const keep = body.clearSecret ? '' : str(body.secret, 200)
      const result = db().prepare('UPDATE webhooks SET name = ?, event = ?, url = ?, enabled = ?, secret = CASE WHEN ? = \'\' AND ? = 0 THEN secret ELSE ? END WHERE id = ?')
        .run(name, event, url, enabled, keep, body.clearSecret ? 1 : 0, keep, id)
      if (!result.changes) return fail('Not found', 404)
      return ok({ id })
    }
    const created = db().prepare('INSERT INTO webhooks (name, event, url, secret, enabled) VALUES (?, ?, ?, ?, ?)').run(name, event, url, str(body.secret, 200), enabled)
    return ok({ id: Number(created.lastInsertRowid) })
  }

  if (resource === 'webhook-retry') {
    const result = db().prepare('UPDATE webhook_outbox SET failed = 0, attempts = 0, nextAttempt = ? WHERE failed = 1').run(Date.now())
    await drainOutbox()
    return ok({ retried: Number(result.changes) })
  }

  if (resource === 'webhook-test') {
    const hook = db().prepare('SELECT * FROM webhooks WHERE id = ?').get(Number(body.id)) as { id: number; name: string; url: string; secret: string; event: string } | undefined
    if (!hook) return fail('Not found', 404)
    const sample = sampleEvent(hook.event)
    const result = await deliver(hook, hook.event === '*' ? 'test' : hook.event, { test: true, ...sample })
    return result.ok ? ok({ detail: result.detail }) : fail(`The webhook failed: ${result.detail}`, 502)
  }

  if (resource === 'content') {
    const kind = str(body.kind, 20)
    if (!CONTENT_KINDS.includes(kind)) return fail('Unknown content type')
    const result = normaliseContent(kind, body.data)
    if ('error' in result) return fail(result.error)
    const { item } = result
    const original = str(body.originalSlug, 80)
    const sort = Number.isInteger(body.sort) ? Number(body.sort) : 0
    const runUrl = str(body.runUrl, 500)
    if (kind === 'automation' && runUrl && !isAllowedUrl(runUrl)) return fail('Use an https:// webhook URL. Plain http:// is only allowed for a local or private-network n8n.')
    const clash = db().prepare('SELECT 1 FROM content WHERE kind = ? AND slug = ?').get(kind, item.slug)
    if (clash && item.slug !== original) return fail('Another item already uses that web address (slug).', 409)
    db().exec('BEGIN IMMEDIATE')
    try {
      if (original && original !== item.slug) db().prepare('DELETE FROM content WHERE kind = ? AND slug = ?').run(kind, original)
      db().prepare(
        `INSERT INTO content (kind, slug, data, published, sort, updated) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT (kind, slug) DO UPDATE SET data = excluded.data, published = excluded.published,
           sort = excluded.sort, updated = excluded.updated`,
      ).run(kind, item.slug, JSON.stringify(item), body.published ? 1 : 0, sort, new Date().toISOString())
      // Run settings are kept apart from the public content so webhook URLs are never published.
      if (kind === 'automation') {
        if (original && original !== item.slug) db().prepare('UPDATE automation_hooks SET slug = ? WHERE slug = ?').run(item.slug, original)
        if (typeof body.runUrl === 'string')
          db().prepare('INSERT INTO automation_hooks (slug, url) VALUES (?, ?) ON CONFLICT (slug) DO UPDATE SET url = excluded.url').run(item.slug, runUrl)
        // A blank secret keeps the stored one.
        if (str(body.runSecret, 200))
          db().prepare('UPDATE automation_hooks SET secret = ? WHERE slug = ?').run(str(body.runSecret, 200), item.slug)
      }
      if (kind === 'post' && original && original !== item.slug) db().prepare('UPDATE views SET slug = ? WHERE slug = ?').run(item.slug, original)
      db().exec('COMMIT')
    } catch (error) {
      db().exec('ROLLBACK')
      throw error
    }
    return ok({ slug: item.slug })
  }

  if (resource === 'media') {
    try {
      return ok(await importMedia(body))
    } catch (error) {
      return fail((error as Error).message)
    }
  }

  if (resource === 'reorder') {
    const kind = str(body.kind, 20)
    if (!CONTENT_KINDS.includes(kind)) return fail('Unknown content type')
    const slugs = Array.isArray(body.slugs) ? body.slugs.filter((s): s is string => typeof s === 'string').slice(0, 500) : []
    if (!slugs.length || new Set(slugs).size !== slugs.length) return fail('Send the full list of items in the new order.')
    db().exec('BEGIN IMMEDIATE')
    try {
      const update = db().prepare('UPDATE content SET sort = ? WHERE kind = ? AND slug = ?')
      slugs.forEach((slug, index) => update.run(index, kind, slug))
      db().exec('COMMIT')
    } catch (error) {
      db().exec('ROLLBACK')
      throw error
    }
    return ok()
  }

  if (resource === 'run') {
    const slug = str(body.slug, 80)
    const hook = db().prepare('SELECT url, secret FROM automation_hooks WHERE slug = ?').get(slug) as { url: string; secret: string } | undefined
    if (!hook?.url) return fail('Add a run webhook URL to this automation first.')
    const result = await deliver({ id: 0, name: `Run: ${slug}`, url: hook.url, secret: hook.secret }, 'manual-run', { automation: slug })
    if (!result.ok) return fail(`The webhook failed: ${result.detail}`, 502)
    db().prepare('UPDATE automation_hooks SET runs = runs + 1, last_run = ? WHERE slug = ?').run(new Date().toISOString(), slug)
    return ok()
  }

  if (resource === 'settings') {
    const result = normaliseSettings(body)
    if ('error' in result) return fail(result.error)
    db().prepare("INSERT INTO meta (key, value) VALUES ('settings', ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value")
      .run(JSON.stringify(result.settings))
    return ok()
  }
  return fail('Not found', 404)
}

export async function PATCH(request: Request, { params }: Context) {
  const denied = await guard(request)
  if (denied) return denied
  const { resource } = await params
  const body = await readJson(request)
  const id = Number(body?.id)
  if (!body || !Number.isInteger(id)) return fail('Invalid request')
  if (!['leads', 'bookings', 'invoices'].includes(resource)) return fail('Not found', 404)
  const now = new Date().toISOString()
  const has = (key: string) => body[key] !== undefined
  const status = str(body.status, 20)
  const statuses = { leads: LEAD_STATUSES, bookings: BOOKING_STATUSES, invoices: INVOICE_STATUSES }[resource]!
  if (has('status') && !statuses.includes(status)) return fail('Unknown status')
  const before = db().prepare(`SELECT * FROM ${resource} WHERE id = ?`).get(id) as Record<string, unknown> | undefined
  if (!before) return fail('Not found', 404)
  const set: Record<string, string | number | null> = {}
  if (has('status')) set.status = status
  const phones = (keys: string[]) => {
    for (const key of keys) if (has(key)) {
      const value = phoneOrBlank(body[key])
      if (value === null) return 'Phone numbers need the country code, for example +91 98765 43210.'
      set[key] = value
    }
    return null
  }
  const email = () => has('email') && str(body.email) && !isEmail(str(body.email)) ? 'Enter a valid email address.' : null
  let problem: string | null = null

  if (resource === 'leads') {
    problem = phones(['phone', 'whatsapp']) || email()
    if (has('name') && str(body.name, 100).length < 1) problem ||= 'Name is required.'
    for (const [key, max] of [['name', 100], ['email', 200], ['company', 150], ['service', 100], ['message', 6000], ['notes', 4000], ['bestTime', 60]] as const)
      if (has(key)) set[key] = str(body[key], max)
    if (has('value')) set.value = body.value === '' || body.value == null ? null : money(body.value)
    set.updated = now
  } else if (resource === 'bookings') {
    problem = phones(['phone', 'whatsapp']) || email()
    for (const [key, max] of [['name', 100], ['email', 200], ['notes', 2000], ['adminNote', 2000], ['bestTime', 60]] as const) if (has(key)) set[key] = str(body[key], max)
    if (has('type')) { if (!CALL_TYPE_VALUES.includes(str(body.type, 60))) problem ||= 'Unknown call type.'; else set.type = str(body.type, 60) }
    if (has('date') || has('time')) {
      const date = has('date') ? str(body.date, 10) : String(before.date)
      const time = has('time') ? str(body.time, 20) : String(before.time)
      if (!validDate(date) || !BOOKING_SLOTS.includes(time)) problem ||= 'Choose a valid date and time.'
      else {
        set.date = date
        set.time = time
        // Rescheduling onto a blocked slot is refused; the admin can remove the block first.
        const moved = date !== before.date || time !== before.time
        // A new slot needs its own reminder and follow-up.
        if (moved) { set.reminded = 0; set.followed = 0 }
        if (moved && slotState(date).blocked.includes(time)) problem ||= 'That slot is blocked in Availability.'
      }
    }
  } else {
    problem = email()
    const totals = has('items') || has('amount') || has('taxRate') ? invoiceTotals(body) : null
    if (totals) {
      if (!totals.amount) problem ||= 'Amount must be more than zero.'
      else { set.amount = totals.amount; if (has('items')) set.items = JSON.stringify(totals.items); if (has('taxRate')) set.taxRate = totals.taxRate }
    }
    for (const [key, max] of [['number', 40], ['client', 150], ['email', 200], ['address', 400], ['service', 150], ['notes', 1500], ['issued', 10], ['due', 10]] as const)
      if (has(key)) set[key] = str(body[key], max)
    if (has('number') && !set.number) problem ||= 'Invoice number is required.'
    if (has('client') && !set.client) problem ||= 'Client is required.'
  }
  if (problem) return fail(problem)
  const keys = Object.keys(set)
  if (!keys.length) return ok()
  try {
    db().prepare(`UPDATE ${resource} SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`).run(...keys.map((k) => set[k]), id)
  } catch (error) {
    if (String(error).includes('UNIQUE')) return fail(resource === 'invoices' ? 'That invoice number already exists.' : 'Another booking already holds that slot.', 409)
    throw error
  }
  const after = db().prepare(`SELECT * FROM ${resource} WHERE id = ?`).get(id) as Record<string, unknown>
  if (resource === 'bookings') emit('booking.updated', { ...bookingData(after), previousStatus: before.status, previousDate: before.date, previousTime: before.time })
  else if (resource === 'leads') emit('lead.updated', { lead: after, previousStatus: before.status })
  else if (before.status !== after.status && after.status === 'Paid') emit('invoice.paid', { invoice: after })
  return ok()
}

export async function DELETE(request: Request, { params }: Context) {
  const denied = await guard(request)
  if (denied) return denied
  const { resource } = await params
  const query = new URL(request.url).searchParams
  if (resource === 'content') {
    const result = db().prepare('DELETE FROM content WHERE kind = ? AND slug = ?')
      .run(query.get('kind') || '', query.get('slug') || '')
    if (result.changes && query.get('kind') === 'automation') db().prepare('DELETE FROM automation_hooks WHERE slug = ?').run(query.get('slug') || '')
    if (result.changes && query.get('kind') === 'post') db().prepare('DELETE FROM views WHERE slug = ?').run(query.get('slug') || '')
    return result.changes ? ok() : fail('Not found', 404)
  }
  if (!['leads', 'bookings', 'invoices', 'blocks', 'webhooks'].includes(resource)) return fail('Not found', 404)
  if (resource === 'webhooks') {
    db().prepare('DELETE FROM webhook_log WHERE hook = ?').run(Number(query.get('id')))
    db().prepare('DELETE FROM webhook_outbox WHERE hook = ?').run(Number(query.get('id')))
  }
  const result = db().prepare(`DELETE FROM ${resource} WHERE id = ?`).run(Number(query.get('id')))
  return result.changes ? ok() : fail('Not found', 404)
}
