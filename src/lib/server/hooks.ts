import 'server-only'
import { after } from 'next/server'
import { CALL_LABELS, CALL_MINUTES } from '@/lib/site-types'
import { slotStart } from './availability'
import { db } from './db'

export interface Hook { id: number; name: string; event: string; url: string; secret: string; enabled: number }

export const isHttpUrl = (url: string) => /^https?:\/\/[^\s]+$/i.test(url)

/** Posts one event to one webhook and records the outcome. Never throws. */
export async function deliver(hook: Pick<Hook, 'id' | 'name' | 'url' | 'secret'>, event: string, data: Record<string, unknown>) {
  let ok = false
  let detail = ''
  try {
    const response = await fetch(hook.url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-webhook-event': event,
        ...(hook.secret ? { 'x-webhook-secret': hook.secret } : {}),
      },
      body: JSON.stringify({ event, sentAt: new Date().toISOString(), ...data }),
      signal: AbortSignal.timeout(8000),
    })
    ok = response.ok
    detail = `HTTP ${response.status} ${(await response.text().catch(() => '')).slice(0, 300)}`.trim()
  } catch (error) {
    detail = error instanceof Error ? error.message : 'Request failed'
  }
  const now = new Date().toISOString()
  if (hook.id) {
    db().prepare('UPDATE webhooks SET lastStatus = ?, lastRun = ? WHERE id = ?').run(ok ? 'OK' : 'Failed', now, hook.id)
    db().prepare('INSERT INTO webhook_log (hook, name, event, ok, detail, created) VALUES (?, ?, ?, ?, ?, ?)').run(hook.id, hook.name, event, ok ? 1 : 0, detail, now)
    db().prepare('DELETE FROM webhook_log WHERE id <= (SELECT MAX(id) FROM webhook_log) - 200').run()
  }
  return { ok, detail }
}

/** Sends an event to every enabled webhook that listens to it, after the response has gone out. */
export function emit(event: string, data: Record<string, unknown>) {
  const hooks = db().prepare("SELECT * FROM webhooks WHERE enabled = 1 AND (event = ? OR event = '*')").all(event) as unknown as Hook[]
  const targets: Pick<Hook, 'id' | 'name' | 'url' | 'secret'>[] = [...hooks]
  // Older setups used one environment variable for everything; keep it working.
  if (process.env.NOTIFY_WEBHOOK_URL) targets.push({ id: 0, name: 'NOTIFY_WEBHOOK_URL', url: process.env.NOTIFY_WEBHOOK_URL, secret: '' })
  if (!targets.length) return
  after(async () => {
    await Promise.allSettled(targets.map((hook) => deliver(hook, event, data)))
  })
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
