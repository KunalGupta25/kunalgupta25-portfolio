import 'server-only'
import { BOOKING_SLOTS } from '@/lib/site-types'
import { db } from './db'

/** Start time of a slot as a UTC timestamp. Slots are in India Standard Time (UTC+05:30). */
export function slotStart(date: string, time: string): number {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)/.exec(time)!
  const hour = (Number(match[1]) % 12) + (match[3] === 'PM' ? 12 : 0)
  return Date.parse(`${date}T${String(hour).padStart(2, '0')}:${match[2]}:00+05:30`)
}

export const validDate = (date: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)) && new Date(date).toISOString().slice(0, 10) === date

const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()

/** Why each slot of a day cannot be booked. */
export function slotState(date: string) {
  const booked = (db().prepare("SELECT time FROM bookings WHERE date = ? AND status <> 'Cancelled'").all(date) as { time: string }[]).map((r) => r.time)
  const rules = db().prepare('SELECT time FROM blocks WHERE date = ? OR weekday = ?').all(date, weekday(date)) as { time: string }[]
  const blocked = rules.some((r) => r.time === '') ? [...BOOKING_SLOTS] : rules.map((r) => r.time)
  const past = BOOKING_SLOTS.filter((slot) => slotStart(date, slot) <= Date.now())
  return { booked, blocked: [...new Set(blocked)], past, unavailable: [...new Set([...booked, ...blocked, ...past])] }
}

/** Dates in a month (YYYY-MM) with no free slot left. */
export function fullDates(month: string): string[] {
  const [year, mon] = month.split('-').map(Number)
  const days = new Date(Date.UTC(year, mon, 0)).getUTCDate()
  const out: string[] = []
  for (let d = 1; d <= days; d++) {
    const date = `${month}-${String(d).padStart(2, '0')}`
    if (slotState(date).unavailable.length >= BOOKING_SLOTS.length) out.push(date)
  }
  return out
}
