import { NextResponse } from 'next/server'
import { slotState, slotStart, fullDates, validDate } from '@/lib/server/availability'
import { parseContact } from '@/lib/server/contact'
import { db } from '@/lib/server/db'
import { bookingData, emit } from '@/lib/server/hooks'
import { fail, isEmail, rateLimited, readJson, sameOrigin, str } from '@/lib/server/http'
import { passesTurnstile } from '@/lib/server/turnstile'
import { BOOKING_SLOTS, CALL_TYPE_VALUES } from '@/lib/site-types'

export const dynamic = 'force-dynamic'

/**
 * ?date=YYYY-MM-DD: which slots of that day are taken, blocked or past.
 * ?month=YYYY-MM: days that have no free slot. Returns no personal data.
 */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams
  const month = query.get('month') || ''
  if (/^\d{4}-\d{2}$/.test(month) && validDate(`${month}-01`)) return NextResponse.json({ full: fullDates(month) })
  const date = query.get('date') || ''
  if (!validDate(date)) return fail('Invalid date')
  return NextResponse.json(slotState(date))
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail('Cross-site request blocked', 403)
  if (rateLimited(request, 'booking', 5, 40)) return fail('Too many requests. Please try again later.', 429)
  const body = await readJson(request)
  if (!body) return fail('Invalid request')
  if (str(body.website)) return NextResponse.json({ ok: true })
  if (!(await passesTurnstile(body.turnstileToken))) return fail('Please complete the verification and try again.', 403)
  const contact = parseContact(body, true)
  if ('error' in contact) return fail(contact.error)
  const booking = {
    name: str(body.name, 100),
    email: str(body.email, 200),
    ...contact.details,
    type: str(body.type, 60),
    date: str(body.date, 10),
    time: str(body.time, 20),
    notes: str(body.notes, 2000),
  }
  if (booking.name.length < 2) return fail('Please enter your name.')
  if (!isEmail(booking.email)) return fail('Please enter a valid email address.')
  if (!CALL_TYPE_VALUES.includes(booking.type)) return fail('Choose a call type.')
  if (!validDate(booking.date) || !BOOKING_SLOTS.includes(booking.time)) return fail('Choose a date and time.')
  const start = slotStart(booking.date, booking.time)
  if (start <= Date.now() || start > Date.now() + 180 * 86_400_000) return fail('Choose a time within the next six months.')
  if (slotState(booking.date).blocked.includes(booking.time)) return fail('I am not available at that time. Please choose another.', 409)
  let id: number
  try {
    id = Number(db().prepare(
      'INSERT INTO bookings (name, email, phone, whatsapp, bestTime, timezone, type, date, time, notes, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).run(booking.name, booking.email, booking.phone, booking.whatsapp, booking.bestTime, booking.timezone, booking.type, booking.date,
      booking.time, booking.notes, new Date().toISOString()).lastInsertRowid)
  } catch (error) {
    if (String(error).includes('UNIQUE')) return fail('That slot was just taken. Please choose another.', 409)
    throw error
  }
  emit('booking.created', bookingData({ id, status: 'Pending', ...booking }))
  return NextResponse.json({ ok: true }, { status: 201 })
}
