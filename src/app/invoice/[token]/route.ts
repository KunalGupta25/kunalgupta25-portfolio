import { db } from '@/lib/server/db'
import { invoicePdf, type InvoiceRow } from '@/lib/server/invoice-pdf'
import { getSettings } from '@/lib/server/site'

export const dynamic = 'force-dynamic'

/** Shareable invoice. The long random token in the link is the only access control. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const invoice = /^[a-f0-9]{32}$/.test(token)
    ? (db().prepare('SELECT * FROM invoices WHERE token = ?').get(token) as unknown as InvoiceRow | undefined)
    : undefined
  if (!invoice) return new Response('Not found', { status: 404 })
  const pdf = await invoicePdf(invoice, getSettings())
  return new Response(Buffer.from(pdf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="Invoice-${invoice.number.replace(/[^A-Za-z0-9_-]+/g, '-')}.pdf"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
