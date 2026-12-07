import 'server-only'
import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib'
import type { Settings } from '@/lib/site-types'

export interface InvoiceRow {
  number: string; client: string; email: string; address: string; service: string; amount: number
  status: string; issued: string; due: string; items: string; taxRate: number; notes: string
}
export interface InvoiceItem { description: string; qty: number; rate: number }

export const parseItems = (json: string): InvoiceItem[] => {
  try {
    const list = JSON.parse(json)
    return Array.isArray(list) ? list.map((i) => ({ description: String(i.description ?? ''), qty: Number(i.qty) || 0, rate: Number(i.rate) || 0 })) : []
  } catch {
    return []
  }
}

// The built-in PDF fonts only cover Western characters; anything else becomes "?".
const safe = (text: string) => text.replace(/₹/g, 'INR ').replace(/[^\x20-\x7E\xA0-\xFF\n]/g, '?')
const money = (n: number) => `INR ${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
const date = (iso: string) => (iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '-')

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = []
  for (const paragraph of safe(text).split('\n')) {
    let line = ''
    for (const word of paragraph.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word
      if (font.widthOfTextAtSize(next, size) > width && line) {
        lines.push(line)
        line = word
      } else line = next
    }
    lines.push(line)
  }
  return lines
}

export async function invoicePdf(invoice: InvoiceRow, settings: Settings): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595, 842])
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const ink = rgb(0.1, 0.12, 0.11)
  const muted = rgb(0.4, 0.43, 0.42)
  const accent = rgb(0.12, 0.36, 0.29)
  const left = 50
  const right = 545
  let y = 790
  const text = (value: string, x: number, size = 10, f = font, color = ink) => page.drawText(safe(value), { x, y, size, font: f, color })
  const rightText = (value: string, f = font, size = 10, color = ink) =>
    page.drawText(safe(value), { x: right - f.widthOfTextAtSize(safe(value), size), y, size, font: f, color })

  text('INVOICE', left, 26, bold, accent)
  rightText(invoice.number, bold, 14)
  y -= 16
  rightText(invoice.status === 'Paid' ? 'PAID' : 'PAYMENT DUE', bold, 10, invoice.status === 'Paid' ? accent : rgb(0.7, 0.35, 0.1))
  y -= 34

  const top = y
  text('FROM', left, 8, bold, muted); y -= 14
  text(settings.legalName || settings.siteTitle, left, 11, bold); y -= 14
  for (const line of [settings.email, settings.location]) { if (line) { text(line, left, 10, font, muted); y -= 13 } }
  const fromEnd = y
  y = top
  const col = 310
  text('BILL TO', col, 8, bold, muted); y -= 14
  text(invoice.client, col, 11, bold); y -= 14
  for (const line of [invoice.email, ...wrap(invoice.address, font, 10, right - col)]) { if (line) { text(line, col, 10, font, muted); y -= 13 } }
  y = Math.min(y, fromEnd) - 14

  const meta: [string, string][] = [['Issue date', date(invoice.issued)], ['Due date', date(invoice.due)]]
  for (const [label, value] of meta) { text(label, left, 9, font, muted); text(value, left + 70, 10); y -= 14 }
  y -= 14

  page.drawRectangle({ x: left, y: y - 6, width: right - left, height: 22, color: rgb(0.93, 0.95, 0.94) })
  text('Description', left + 8, 9, bold)
  const qtyX = 330, rateX = 395
  text('Qty', qtyX, 9, bold); text('Rate', rateX, 9, bold)
  page.drawText('Amount', { x: right - 8 - bold.widthOfTextAtSize('Amount', 9), y, size: 9, font: bold, color: ink })
  y -= 26

  const stored = parseItems(invoice.items).filter((i) => i.description || i.rate)
  const items = stored.length ? stored : [{ description: invoice.service || 'Services', qty: 1, rate: invoice.amount }]
  let subtotal = 0
  for (const item of items) {
    const lines = wrap(item.description, font, 10, qtyX - left - 20)
    const amount = item.qty * item.rate
    subtotal += amount
    const startY = y
    lines.forEach((line, n) => { page.drawText(line, { x: left + 8, y: startY - n * 13, size: 10, font, color: ink }) })
    page.drawText(String(item.qty), { x: qtyX, y: startY, size: 10, font, color: ink })
    page.drawText(money(item.rate), { x: rateX, y: startY, size: 10, font, color: ink })
    const a = money(amount)
    page.drawText(a, { x: right - 8 - font.widthOfTextAtSize(a, 10), y: startY, size: 10, font, color: ink })
    y -= Math.max(1, lines.length) * 13 + 8
    page.drawLine({ start: { x: left, y: y + 4 }, end: { x: right, y: y + 4 }, thickness: 0.5, color: rgb(0.85, 0.87, 0.86) })
    y -= 8
  }

  const row = (label: string, value: string, strong = false) => {
    const f = strong ? bold : font
    const size = strong ? 12 : 10
    page.drawText(label, { x: 380, y, size, font: f, color: strong ? accent : muted })
    page.drawText(value, { x: right - 8 - f.widthOfTextAtSize(value, size), y, size, font: f, color: strong ? accent : ink })
    y -= strong ? 20 : 15
  }
  y -= 4
  if (invoice.taxRate > 0) {
    row('Subtotal', money(subtotal))
    row(`Tax (${invoice.taxRate}%)`, money(invoice.amount - subtotal))
  }
  row('Total', money(invoice.amount), true)
  y -= 14

  for (const [title, body] of [['PAYMENT DETAILS', settings.paymentDetails], ['NOTES', invoice.notes]]) {
    if (!body) continue
    text(title, left, 8, bold, muted); y -= 14
    for (const line of wrap(body, font, 10, right - left)) { text(line, left, 10); y -= 13 }
    y -= 12
  }
  page.drawText(safe(`Thank you for your business - ${settings.siteTitle}`), { x: left, y: 40, size: 9, font, color: muted })
  pdf.setTitle(`Invoice ${invoice.number}`)
  pdf.setAuthor(settings.legalName || settings.siteTitle)
  return pdf.save()
}
