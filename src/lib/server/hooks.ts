import 'server-only'
import { createHmac, randomUUID } from 'node:crypto'
import { after } from 'next/server'
import { CALL_LABELS, CALL_MINUTES } from '@/lib/site-types'
import { slotStart } from './availability'
import { db } from './db'

export interface Hook { id: number; name: string; event: string; url: string; secret: string; enabled: number }
type Target = Pick<Hook, 'id' | 'name' | 'url' | 'secret'>

/** https anywhere; plain http only for local and private-network hosts (a local or Docker n8n). */
export function isAllowedUrl(value: string): boolean {
  if (!/^https?:\/\/[^\s]+$/i.test(value)) return false
  try {
    const { protocol, hostname } = new URL(value)
    if (protocol === 'https:') return true
    if (hostname === '[::1]' || hostname === 'localhost' || /\.(local|internal|localhost)$/.test(hostname)) return true
    if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(hostname)
    return !hostname.includes('.') && !hostname.startsWith('[')
  } catch {
    return false
  }
}

/** Fields that stay inside the admin and are never sent to a workflow. */
const PRIVATE_FIELDS: Record<string, string[]> = {
  booking: ['adminNote', 'reminded', 'followed'],
  lead: ['notes', 'value'],
  invoice: ['reminders', 'lastReminded'],
}

export function publicData(data: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(data).map(([key, value]) => {
    const hidden = PRIVATE_FIELDS[key]
    if (!hidden || !value || typeof value !== 'object') return [key, value]
    return [key, Object.fromEntries(Object.entries(value).filter(([field]) => !hidden.includes(field)))]
  }))
}

/**
 * Posts one event to one webhook and records the outcome. Never throws.
 * With a secret, the request carries `x-webhook-signature`: HMAC-SHA256 of "<x-webhook-timestamp>.<raw body>".
 */
export async function deliver(hook: Target, event: string, data: Record<string, unknown>, deliveryId: string = randomUUID()) {
  let ok = false
  let detail = ''
  try {
    const body = JSON.stringify({ sentAt: new Date().toISOString(), ...publicData(data), event, deliveryId })
    const timestamp = String(Math.floor(Date.now() / 1000))
    const response = await fetch(hook.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-webhook-event': event,
        'x-webhook-id': deliveryId,
        'x-webhook-timestamp': timestamp,
        ...(hook.secret ? {
          'x-webhook-secret': hook.secret,
          'x-webhook-signature': `sha256=${createHmac('sha256', hook.secret).update(`${timestamp}.${body}`).digest('hex')}`,
        } : {}),
      },
      body,
      // A followed 301/302 would turn the POST into a GET and lose the body.
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
    })
    ok = response.ok
    const location = response.headers.get('location')
    detail = response.status >= 300 && response.status < 400
      ? `HTTP ${response.status} redirect${location ? ` to ${location.slice(0, 200)}` : ''}. Use the final URL.`
      : `HTTP ${response.status} ${(await response.text().catch(() => '')).slice(0, 300)}`.trim()
  } catch (error) {
    detail = error instanceof Error ? error.message : 'Request failed'
  }
  const now = new Date().toISOString()
  if (hook.id) db().prepare('UPDATE webhooks SET lastStatus = ?, lastRun = ? WHERE id = ?').run(ok ? 'OK' : 'Failed', now, hook.id)
  db().prepare('INSERT INTO webhook_log (hook, name, event, ok, detail, created) VALUES (?, ?, ?, ?, ?, ?)').run(hook.id, hook.name, event, ok ? 1 : 0, detail, now)
  db().prepare('DELETE FROM webhook_log WHERE id <= (SELECT MAX(id) FROM webhook_log) - 200').run()
  return { ok, detail }
}

/** Waits before retries 1 to 5. After the last one the delivery is kept as failed until retried by hand. */
const RETRY_MINUTES = [1, 5, 30, 120, 360]
const CLAIM_MS = 60_000

interface Queued { id: number; hook: number; event: string; payload: string; deliveryId: string; attempts: number }

function targetFor(id: number): Target | undefined {
  if (!id) {
    const url = process.env.NOTIFY_WEBHOOK_URL
    return url ? { id: 0, name: 'NOTIFY_WEBHOOK_URL', url, secret: '' } : undefined
  }
  return db().prepare('SELECT id, name, url, secret FROM webhooks WHERE id = ? AND enabled = 1').get(id) as Target | undefined
}

async function send(row: Queued) {
  // Claim the row first so an overlapping run cannot send it twice.
  const now = Date.now()
  const claimed = db().prepare('UPDATE webhook_outbox SET nextAttempt = ? WHERE id = ? AND failed = 0 AND nextAttempt <= ?').run(now + CLAIM_MS, row.id, now)
  if (!claimed.changes) return
  const drop = () => db().prepare('DELETE FROM webhook_outbox WHERE id = ?').run(row.id)
  const hook = targetFor(row.hook)
  if (!hook) return void drop() // switched off or deleted since the event happened
  const result = await deliver(hook, row.event, JSON.parse(row.payload), row.deliveryId)
  if (result.ok) return void drop()
  const wait = RETRY_MINUTES[row.attempts]
  db().prepare('UPDATE webhook_outbox SET attempts = attempts + 1, nextAttempt = ?, failed = ? WHERE id = ?')
    .run(Date.now() + (wait ?? 0) * 60_000, wait === undefined ? 1 : 0, row.id)
  db().prepare('DELETE FROM webhook_outbox WHERE failed = 1 AND id <= (SELECT MAX(id) FROM webhook_outbox) - 500').run()
}

/** Sends everything that is due. Safe to call at any time. */
export async function drainOutbox() {
  const due = db().prepare('SELECT * FROM webhook_outbox WHERE failed = 0 AND nextAttempt <= ? ORDER BY id LIMIT 20').all(Date.now()) as unknown as Queued[]
  await Promise.allSettled(due.map(send))
}

/** Queues an event for every enabled webhook that listens to it and sends it after the response has gone out. */
export function emit(event: string, data: Record<string, unknown>) {
  const ids = (db().prepare("SELECT id FROM webhooks WHERE enabled = 1 AND (event = ? OR event = '*')").all(event) as { id: number }[]).map((h) => h.id)
  // Older setups used one environment variable for everything; keep it working.
  if (process.env.NOTIFY_WEBHOOK_URL) ids.push(0)
  if (!ids.length) return
  const insert = db().prepare('INSERT INTO webhook_outbox (hook, event, payload, deliveryId, nextAttempt, created) VALUES (?, ?, ?, ?, ?, ?)')
  const payload = JSON.stringify({ sentAt: new Date().toISOString(), ...publicData(data) })
  for (const id of ids) insert.run(id, event, payload, randomUUID(), Date.now(), new Date().toISOString())
  after(drainOutbox)
}

/** Everything a workflow needs to put a call in a calendar. Times are India Standard Time. */
export function bookingData(b: Record<string, unknown>) {
  const start = slotStart(String(b.date), String(b.time))
  const minutes = CALL_MINUTES[String(b.type)] ?? 30
  const iso = (ms: number) => new Date(ms).toISOString()
  return {
    booking: {
      ...b,
      typeLabel: CALL_LABELS[String(b.type)] ?? b.type,
      durationMinutes: minutes,
      startsAt: iso(start),
      endsAt: iso(start + minutes * 60_000),
      timeZone: 'Asia/Kolkata',
    },
  }
}
