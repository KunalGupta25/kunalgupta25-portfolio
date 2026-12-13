import { NextResponse } from 'next/server'
import { parseContact } from '@/lib/server/contact'
import { db } from '@/lib/server/db'
import { emit } from '@/lib/server/hooks'
import { passesTurnstile } from '@/lib/server/turnstile'
import { fail, isEmail, rateLimited, readJson, sameOrigin, str } from '@/lib/server/http'

/** Contact messages and project briefs. Both land in the admin Leads list. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail('Cross-site request blocked', 403)
  if (rateLimited(request, 'enquiry', 5, 60)) return fail('Too many messages. Please email me instead.', 429)
  const body = await readJson(request)
  if (!body) return fail('Invalid request')
  if (str(body.website)) return NextResponse.json({ ok: true }) // honeypot
  if (!(await passesTurnstile(body.turnstileToken))) return fail('Please complete the verification and try again.', 403)
  const source = body.source === 'brief' ? 'brief' : 'contact'
  const contact = parseContact(body, source === 'brief')
  if ('error' in contact) return fail(contact.error)
  const lead = {
    source,
    name: str(body.name, 100),
    email: str(body.email, 200),
    ...contact.details,
    company: str(body.company, 150),
    service: str(body.service, 100),
    message: str(body.message, 6000),
  }
  if (lead.name.length < 2) return fail('Please enter your name.')
  if (!isEmail(lead.email)) return fail('Please enter a valid email address.')
  if (lead.message.length < 10) return fail('Please add a few more details.')
  const id = Number(db().prepare(
    'INSERT INTO leads (source, name, email, phone, whatsapp, bestTime, timezone, company, service, message, created) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
  ).run(lead.source, lead.name, lead.email, lead.phone, lead.whatsapp, lead.bestTime, lead.timezone, lead.company, lead.service,
    lead.message, new Date().toISOString()).lastInsertRowid)
  emit(source === 'brief' ? 'brief.created' : 'contact.created', { lead: { id, status: 'New', ...lead } })
  return NextResponse.json({ ok: true }, { status: 201 })
}
