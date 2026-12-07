'use client'

import { CalendarDays, Clock, Copy, ExternalLink, FileText, MessageCircle, Pencil, Phone, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { StatusChip } from '@/components/site/StatusChip'
import { BEST_TIMES, BOOKING_SLOTS, BOOKING_STATUSES, CALL_LABELS, INVOICE_STATUSES, todayIST } from '@/lib/site-types'
import { cn } from '@/lib/utils'
import { rupees, selectClass, shortDate, useAdminData, whatsappLink, type Booking, type Invoice, type InvoiceItem, type Mutate } from './api'

const typeLabel = (type: string) => CALL_LABELS[type] ?? type
const parseItems = (json: string): InvoiceItem[] => {
  try { const list = JSON.parse(json); return Array.isArray(list) ? list : [] } catch { return [] }
}

interface InvoiceForm {
  id?: number; number: string; client: string; email: string; address: string; service: string; status: string
  issued: string; due: string; taxRate: string; notes: string; items: { description: string; qty: string; rate: string }[]
}
const newInvoice = (): InvoiceForm => ({
  number: '', client: '', email: '', address: '', service: '', status: 'Pending', issued: todayIST(), due: '', taxRate: '0', notes: '',
  items: [{ description: '', qty: '1', rate: '' }],
})
const fromInvoice = (i: Invoice): InvoiceForm => {
  const items = parseItems(i.items)
  return {
    id: i.id, number: i.number, client: i.client, email: i.email, address: i.address, service: i.service, status: i.status,
    issued: i.issued, due: i.due, taxRate: String(i.taxRate || 0), notes: i.notes,
    items: items.length ? items.map((x) => ({ description: x.description, qty: String(x.qty), rate: String(x.rate) }))
      : [{ description: i.service || 'Services', qty: '1', rate: String(i.amount) }],
  }
}

function InvoiceDialog({ form, setForm, mutate, invoice }: { form: InvoiceForm | null; setForm: (f: InvoiceForm | null) => void; mutate: Mutate; invoice?: Invoice }) {
  if (!form) return null
  const subtotal = form.items.reduce((t, i) => t + (Number(i.qty) || 0) * (Number(i.rate) || 0), 0)
  const tax = Math.min(100, Math.max(0, Number(form.taxRate) || 0))
  const total = Math.round(subtotal * (1 + tax / 100))
  const patch = (p: Partial<InvoiceForm>) => setForm({ ...form, ...p })
  const setItem = (n: number, p: Partial<InvoiceForm['items'][number]>) => patch({ items: form.items.map((it, k) => (k === n ? { ...it, ...p } : it)) })
  const link = invoice ? `${window.location.origin}/invoice/${invoice.token}` : ''

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const body = { ...form, taxRate: tax, items: form.items.map((i) => ({ description: i.description, qty: Number(i.qty) || 0, rate: Number(i.rate) || 0 })) }
    if (await mutate('/api/admin/invoices', form.id ? 'PATCH' : 'POST', body, form.id ? 'Invoice saved' : 'Invoice created')) setForm(null)
  }

  return (
    <Dialog open onOpenChange={(o) => !o && setForm(null)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{form.id ? `Edit ${form.number}` : 'New Invoice'}</DialogTitle>
          <DialogDescription>Line items add up to the total. Share the PDF link with your client once it is saved.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="inv-number">Invoice number</Label><Input id="inv-number" required value={form.number} onChange={(e) => patch({ number: e.target.value })} /></div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-status">Status</Label>
              <select id="inv-status" className={cn(selectClass, 'w-full')} value={form.status} onChange={(e) => patch({ status: e.target.value })}>
                {INVOICE_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><Label htmlFor="inv-client">Client</Label><Input id="inv-client" required value={form.client} onChange={(e) => patch({ client: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="inv-email">Client email</Label><Input id="inv-email" type="email" value={form.email} onChange={(e) => patch({ email: e.target.value })} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label htmlFor="inv-address">Client address</Label><Textarea id="inv-address" rows={2} value={form.address} onChange={(e) => patch({ address: e.target.value })} /></div>
            <div className="space-y-1.5"><Label htmlFor="inv-service">Project / service</Label><Input id="inv-service" value={form.service} onChange={(e) => patch({ service: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label htmlFor="inv-issued">Issued</Label><Input id="inv-issued" type="date" value={form.issued} onChange={(e) => patch({ issued: e.target.value })} /></div>
              <div className="space-y-1.5"><Label htmlFor="inv-due">Due</Label><Input id="inv-due" type="date" value={form.due} onChange={(e) => patch({ due: e.target.value })} /></div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Line items</Label>
            {form.items.map((item, n) => (
              <div key={n} className="grid grid-cols-[1fr_4.5rem_6.5rem_auto] items-center gap-2">
                <Input aria-label={`Item ${n + 1} description`} placeholder="Description" value={item.description} onChange={(e) => setItem(n, { description: e.target.value })} />
                <Input aria-label={`Item ${n + 1} quantity`} inputMode="decimal" placeholder="Qty" value={item.qty} onChange={(e) => setItem(n, { qty: e.target.value })} />
                <Input aria-label={`Item ${n + 1} rate`} inputMode="decimal" placeholder="Rate ₹" value={item.rate} onChange={(e) => setItem(n, { rate: e.target.value })} />
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove item ${n + 1}`} disabled={form.items.length === 1}
                  onClick={() => patch({ items: form.items.filter((_, k) => k !== n) })}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={() => patch({ items: [...form.items, { description: '', qty: '1', rate: '' }] })}>
              <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />Add line
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-[8rem_1fr] sm:items-end">
            <div className="space-y-1.5"><Label htmlFor="inv-tax">Tax / GST %</Label><Input id="inv-tax" inputMode="decimal" value={form.taxRate} onChange={(e) => patch({ taxRate: e.target.value })} /></div>
            <p className="text-sm text-muted-foreground sm:text-right">Subtotal {rupees(subtotal)} · Total <span className="text-base font-semibold text-foreground">{rupees(total)}</span></p>
          </div>
          <div className="space-y-1.5"><Label htmlFor="inv-notes">Note shown on the invoice</Label><Textarea id="inv-notes" rows={2} value={form.notes} onChange={(e) => patch({ notes: e.target.value })} placeholder="Payment terms, thank-you line…" /></div>

          {invoice ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
              <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
              <a className="font-medium text-primary hover:underline" href={`/invoice/${invoice.token}`} target="_blank" rel="noreferrer">Open PDF <ExternalLink className="inline h-3 w-3" aria-hidden="true" /></a>
              <Button type="button" variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(link).then(() => toast.success('Invoice link copied'), () => toast.error('Could not copy'))}>
                <Copy className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />Copy shareable link
              </Button>
              {invoice.email ? <a className="text-primary hover:underline" href={`mailto:${invoice.email}?subject=${encodeURIComponent(`Invoice ${invoice.number}`)}&body=${encodeURIComponent(`Hi ${invoice.client},\n\nYour invoice ${invoice.number} is here: ${link}\n\nThank you!`)}`}>Email it</a> : null}
            </div>
          ) : null}

          <DialogFooter className="gap-2 sm:justify-between">
            {form.id ? (
              <Button type="button" variant="ghost" className="text-destructive"
                onClick={async () => { if (confirm(`Delete invoice ${form.number}?`) && (await mutate(`/api/admin/invoices?id=${form.id}`, 'DELETE', undefined, 'Invoice deleted'))) setForm(null) }}>
                Delete invoice
              </Button>
            ) : <span />}
            <Button type="submit">{form.id ? 'Save changes' : 'Create invoice'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function BookingDialog({ booking, onClose, mutate }: { booking?: Booking; onClose: () => void; mutate: Mutate }) {
  const [form, setForm] = useState<Booking | null>(null)
  useEffect(() => setForm(booking ? { ...booking } : null), [booking])
  if (!booking || !form) return null
  const set = (key: keyof Booking) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setForm({ ...form, [key]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const { id, name, email, phone, whatsapp, bestTime, type, date, time, status, adminNote } = form
    if (await mutate('/api/admin/bookings', 'PATCH', { id, name, email, phone, whatsapp, bestTime, type, date, time, status, adminNote }, 'Booking saved')) onClose()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{booking.name}</DialogTitle>
          <DialogDescription>{typeLabel(booking.type)} · booked {shortDate(booking.created)}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          {booking.notes ? (
            <div className="rounded-lg border bg-muted/40 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Pre-call notes from the client</p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm">{booking.notes}</p>
            </div>
          ) : <p className="text-sm text-muted-foreground">The client left no pre-call notes.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="bk-name">Name</Label><Input id="bk-name" value={form.name} onChange={set('name')} /></div>
            <div className="space-y-1.5"><Label htmlFor="bk-email">Email</Label><Input id="bk-email" type="email" value={form.email} onChange={set('email')} /></div>
            <div className="space-y-1.5"><Label htmlFor="bk-phone">Calling number</Label><Input id="bk-phone" inputMode="tel" value={form.phone} onChange={set('phone')} /></div>
            <div className="space-y-1.5"><Label htmlFor="bk-wa">WhatsApp</Label><Input id="bk-wa" inputMode="tel" value={form.whatsapp} onChange={set('whatsapp')} /></div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="bk-best">Comfortable time to talk</Label>
              <select id="bk-best" className={cn(selectClass, 'w-full')} value={form.bestTime} onChange={set('bestTime')}>
                <option value="">Not given</option>
                {[...new Set([form.bestTime, ...BEST_TIMES].filter(Boolean))].map((t) => <option key={t}>{t}</option>)}
              </select>
              {form.timezone ? <p className="text-xs text-muted-foreground">Their time zone: {form.timezone}</p> : null}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bk-type">Call type</Label>
              <select id="bk-type" className={cn(selectClass, 'w-full')} value={form.type} onChange={set('type')}>
                {Object.entries(CALL_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="bk-status">Status</Label>
              <select id="bk-status" className={cn(selectClass, 'w-full')} value={form.status} onChange={set('status')}>
                {BOOKING_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><Label htmlFor="bk-date">Date</Label><Input id="bk-date" type="date" value={form.date} onChange={set('date')} /></div>
            <div className="space-y-1.5">
              <Label htmlFor="bk-time">Time (IST)</Label>
              <select id="bk-time" className={cn(selectClass, 'w-full')} value={form.time} onChange={set('time')}>
                {BOOKING_SLOTS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="bk-note">Private note</Label><Textarea id="bk-note" rows={2} value={form.adminNote} onChange={set('adminNote')} placeholder="Only you can see this." /></div>
          <div className="flex flex-wrap gap-3 text-sm">
            <a className="text-primary hover:underline" href={`mailto:${booking.email}?subject=${encodeURIComponent(`Our call on ${shortDate(booking.date)}, ${booking.time}`)}`}>Email</a>
            {booking.phone ? <a className="text-primary hover:underline" href={`tel:${booking.phone}`}>Call</a> : null}
            {booking.whatsapp ? <a className="text-primary hover:underline" href={whatsappLink(booking.whatsapp)} target="_blank" rel="noreferrer">WhatsApp</a> : null}
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button type="button" variant="ghost" className="text-destructive"
              onClick={async () => { if (confirm('Delete this booking?') && (await mutate(`/api/admin/bookings?id=${booking.id}`, 'DELETE', undefined, 'Booking deleted'))) onClose() }}>
              Delete booking
            </Button>
            <Button type="submit">Save changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function AdminBilling() {
  const invoices = useAdminData<Invoice[]>('/api/admin/invoices', [])
  const bookings = useAdminData<Booking[]>('/api/admin/bookings', [])
  const [form, setForm] = useState<InvoiceForm | null>(null)
  const [bookingId, setBookingId] = useState<number | null>(null)
  const booking = bookings.data.find((b) => b.id === bookingId)

  const today = todayIST()
  const overdue = (i: Invoice) => i.status === 'Pending' && Boolean(i.due) && i.due < today
  const total = (match: (i: Invoice) => boolean) => rupees(invoices.data.filter(match).reduce((t, i) => t + i.amount, 0))
  const adminBillingSummary = [
    { label: 'Pending', value: total((i) => i.status === 'Pending') },
    { label: 'Received', value: total((i) => i.status === 'Paid') },
    { label: 'Upcoming', value: total((i) => i.status === 'Pending' && i.due >= today) },
    { label: 'Overdue', value: total(overdue) },
  ]
  const current = invoices.data.find((i) => i.id === form?.id)
  const actions = (i: Invoice) => (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => setForm(fromInvoice(i))}><Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />Edit</Button>
      <Button variant="ghost" size="sm" className="h-8 px-2" asChild>
        <a href={`/invoice/${i.token}`} target="_blank" rel="noreferrer"><FileText className="mr-1 h-3.5 w-3.5" aria-hidden="true" />PDF</a>
      </Button>
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {adminBillingSummary.map((tile) => (
          <div key={tile.label} className="rounded-xl border bg-card p-4">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{tile.label}</p>
            <p className="mt-1.5 font-display text-2xl md:text-3xl">{tile.value}</p>
          </div>
        ))}
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="font-display text-xl">Invoices</h4>
          <Button size="sm" className="cta-glow h-9" onClick={() => setForm(newInvoice())}>
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />New Invoice
          </Button>
        </div>
        {invoices.data.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No invoices yet.</p> : null}

        <div className="mt-3 hidden rounded-xl border bg-card md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead><TableHead>Client</TableHead><TableHead>Service</TableHead>
                <TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Issued</TableHead><TableHead className="w-[1%]"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoices.data.map((i) => (
                <TableRow key={i.id}>
                  <TableCell className="font-medium">
                    <button type="button" className="hover:text-primary hover:underline" onClick={() => setForm(fromInvoice(i))}>{i.number}</button>
                  </TableCell>
                  <TableCell>{i.client}</TableCell>
                  <TableCell>{i.service || '—'}</TableCell>
                  <TableCell className="font-semibold">{rupees(i.amount)}</TableCell>
                  <TableCell>
                    <select aria-label={`Status of ${i.number}`} className="h-8 rounded-md border bg-background px-1.5 text-xs"
                      value={i.status} onChange={(e) => invoices.mutate('/api/admin/invoices', 'PATCH', { id: i.id, status: e.target.value })}>
                      {INVOICE_STATUSES.map((s) => <option key={s}>{s}</option>)}
                    </select>
                    {overdue(i) ? <span className="ml-2"><StatusChip status="Overdue" /></span> : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{shortDate(i.issued)}</TableCell>
                  <TableCell>{actions(i)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="mt-3 space-y-3 md:hidden">
          {invoices.data.map((i) => (
            <div key={i.id} className="rounded-xl border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <button type="button" className="text-sm font-semibold hover:underline" onClick={() => setForm(fromInvoice(i))}>{i.number}</button>
                  <p className="text-xs text-muted-foreground">{i.client}</p>
                </div>
                <StatusChip status={overdue(i) ? 'Overdue' : i.status} />
              </div>
              <div className="mt-2 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{i.service || '—'}</span>
                <span className="font-semibold">{rupees(i.amount)}</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Issued {shortDate(i.issued)}</p>
                {actions(i)}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="font-display text-xl">Bookings — Consultation Calls</h4>
        {bookings.data.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No booking requests yet.</p> : null}
        <ul className="mt-3 grid gap-3 lg:grid-cols-2">
          {bookings.data.map((b) => (
            <li key={b.id} className="rounded-xl border bg-card p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <button type="button" className="text-left text-sm font-semibold hover:underline" onClick={() => setBookingId(b.id)}>{b.name}</button>
                  <p className="text-xs text-muted-foreground">{b.email}</p>
                </div>
                <StatusChip status={b.status} />
              </div>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />{shortDate(b.date)}</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" aria-hidden="true" />{b.time} IST</span>
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">{typeLabel(b.type)}</span>
                {b.bestTime ? <span className="rounded-md border border-border bg-muted px-2 py-1 text-xs text-muted-foreground">Best: {b.bestTime}</span> : null}
              </div>
              {b.phone || b.whatsapp ? (
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  {b.phone ? <a className="inline-flex items-center gap-1 text-primary hover:underline" href={`tel:${b.phone}`}><Phone className="h-3 w-3" aria-hidden="true" />{b.phone}</a> : null}
                  {b.whatsapp ? <a className="inline-flex items-center gap-1 text-primary hover:underline" href={whatsappLink(b.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle className="h-3 w-3" aria-hidden="true" />{b.whatsapp}</a> : null}
                </p>
              ) : null}
              <div className="mt-3 rounded-lg bg-muted/50 p-2.5 text-xs">
                <p className="font-medium text-muted-foreground">Pre-call notes</p>
                <p className="mt-0.5 whitespace-pre-wrap break-words">{b.notes || 'No notes left.'}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {b.status === 'Pending' ? <Button size="sm" className="h-8" onClick={() => bookings.mutate('/api/admin/bookings', 'PATCH', { id: b.id, status: 'Confirmed' }, 'Booking confirmed')}>Confirm</Button> : null}
                <Button size="sm" variant="outline" className="h-8" onClick={() => setBookingId(b.id)}><Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />Edit</Button>
                {b.status !== 'Cancelled' ? (
                  <Button size="sm" variant="ghost" className="h-8" onClick={() => confirm(`Cancel the call with ${b.name}? The slot opens up again.`) && bookings.mutate('/api/admin/bookings', 'PATCH', { id: b.id, status: 'Cancelled' }, 'Booking cancelled')}>Cancel call</Button>
                ) : null}
                <Button size="sm" variant="ghost" className="h-8 text-destructive" onClick={() => confirm(`Delete the booking from ${b.name}?`) && bookings.mutate(`/api/admin/bookings?id=${b.id}`, 'DELETE', undefined, 'Booking deleted')}><Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />Delete</Button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <InvoiceDialog form={form} setForm={setForm} mutate={invoices.mutate} invoice={current} />
      <BookingDialog booking={booking} onClose={() => setBookingId(null)} mutate={bookings.mutate} />
    </div>
  )
}
