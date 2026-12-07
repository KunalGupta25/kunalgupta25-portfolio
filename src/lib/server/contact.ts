import 'server-only'
import { str } from './http'

export interface ContactDetails { phone: string; whatsapp: string; bestTime: string; timezone: string }

/** "+91 98765 43210" -> "+919876543210"; null when it is not a plausible international number. */
export function cleanPhone(value: unknown): string | null {
  const text = str(value, 30).replace(/[\s().-]/g, '')
  return /^\+[1-9]\d{7,14}$/.test(text) ? text : null
}

/** Phone, WhatsApp and call-time fields shared by every form that asks for an email. */
export function parseContact(body: Record<string, unknown>, phoneRequired: boolean): { details: ContactDetails } | { error: string } {
  const phone = cleanPhone(body.phone)
  if (str(body.phone) && !phone) return { error: 'Enter your calling number with the country code, for example +91 98765 43210.' }
  if (!phone && phoneRequired) return { error: 'Please add a calling number so I can reach you.' }
  let whatsapp = ''
  if (body.whatsappSame === true) whatsapp = phone ?? ''
  else if (str(body.whatsapp)) {
    whatsapp = cleanPhone(body.whatsapp) ?? ''
    if (!whatsapp) return { error: 'Enter your WhatsApp number with the country code.' }
  }
  const timezone = /^[A-Za-z0-9_/+-]{1,60}$/.test(str(body.timezone, 60)) ? str(body.timezone, 60) : ''
  return { details: { phone: phone ?? '', whatsapp, bestTime: str(body.bestTime, 60), timezone } }
}
