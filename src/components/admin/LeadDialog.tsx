'use client'

import { useEffect, useState } from 'react'
import { BEST_TIMES, LEAD_STATUSES } from '@/lib/site-types'
import { selectClass, whatsappLink, type Lead, type Mutate } from './api'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

const SERVICES = ['Business Website', 'Web App', 'AI Automation', 'White-Label Development']
const blank = { name: '', email: '', phone: '', whatsapp: '', bestTime: '', company: '', service: SERVICES[0], value: '', status: 'New', message: '', notes: '' }

/** Add a lead (no `lead`) or edit every field of an existing one. */
export function LeadDialog({ lead, open, onOpenChange, mutate }: { lead?: Lead; open: boolean; onOpenChange: (open: boolean) => void; mutate: Mutate }) {
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!open) return
    setError('')
    setForm(lead ? { ...blank, ...lead, value: lead.value == null ? '' : String(lead.value) } : blank)
  }, [open, lead])
  const set = (key: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [key]: e.target.value })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) return setError('Name is required.')
    const body = { ...form, ...(lead ? { id: lead.id } : {}) }
    const done = await mutate('/api/admin/leads', lead ? 'PATCH' : 'POST', body, lead ? 'Lead saved' : `Lead added: ${form.name}`)
    if (done) onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{lead ? `Edit ${lead.name}` : 'Add Lead'}</DialogTitle>
          <DialogDescription>{lead ? `Received via ${lead.source}. Change any field and save.` : 'Create a CRM entry.'}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="lead-name">Name</Label><Input id="lead-name" value={form.name} onChange={set('name')} placeholder="e.g. Rahul Verma" /></div>
            <div className="space-y-1.5"><Label htmlFor="lead-company">Company</Label><Input id="lead-company" value={form.company} onChange={set('company')} placeholder="e.g. Northstar Media" /></div>
            <div className="space-y-1.5"><Label htmlFor="lead-email">Email</Label><Input id="lead-email" type="email" value={form.email} onChange={set('email')} /></div>
            <div className="space-y-1.5"><Label htmlFor="lead-phone">Calling number</Label><Input id="lead-phone" inputMode="tel" value={form.phone} onChange={set('phone')} placeholder="+91 98765 43210" /></div>
            <div className="space-y-1.5"><Label htmlFor="lead-whatsapp">WhatsApp</Label><Input id="lead-whatsapp" inputMode="tel" value={form.whatsapp} onChange={set('whatsapp')} placeholder="+91 98765 43210" /></div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-besttime">Best time to talk</Label>
              <select id="lead-besttime" className={cn(selectClass, 'w-full')} value={form.bestTime} onChange={set('bestTime')}>
                <option value="">Not given</option>
                {BEST_TIMES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lead-service">Service</Label>
              <select id="lead-service" className={cn(selectClass, 'w-full')} value={form.service} onChange={set('service')}>
                {[...new Set([form.service, ...SERVICES].filter(Boolean))].map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="space-y-1.5"><Label htmlFor="lead-value">Value (₹)</Label><Input id="lead-value" inputMode="numeric" value={form.value} onChange={set('value')} placeholder="e.g. 1,20,000" /></div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="lead-status">Status</Label>
              <select id="lead-status" className={cn(selectClass, 'w-full')} value={form.status} onChange={set('status')}>
                {LEAD_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="lead-message">Their message</Label><Textarea id="lead-message" rows={3} value={form.message} onChange={set('message')} /></div>
          <div className="space-y-1.5"><Label htmlFor="lead-notes">Private notes and replies</Label><Textarea id="lead-notes" rows={3} value={form.notes} onChange={set('notes')} placeholder="Only you can see this." /></div>
          {lead && (lead.phone || lead.whatsapp || lead.email) ? (
            <div className="flex flex-wrap gap-3 text-sm">
              {lead.email ? <a className="text-primary hover:underline" href={`mailto:${lead.email}`}>Email</a> : null}
              {lead.phone ? <a className="text-primary hover:underline" href={`tel:${lead.phone}`}>Call</a> : null}
              {lead.whatsapp ? <a className="text-primary hover:underline" href={whatsappLink(lead.whatsapp)} target="_blank" rel="noreferrer">WhatsApp</a> : null}
            </div>
          ) : null}
          {error ? <p role="alert" className="text-xs text-destructive">{error}</p> : null}
          <DialogFooter className="gap-2 sm:justify-between">
            {lead ? (
              <Button type="button" variant="ghost" className="text-destructive" onClick={async () => {
                if (confirm(`Delete the lead from ${lead.name}?`) && (await mutate(`/api/admin/leads?id=${lead.id}`, 'DELETE', undefined, 'Lead deleted'))) onOpenChange(false)
              }}>Delete lead</Button>
            ) : <span />}
            <Button type="submit">{lead ? 'Save changes' : 'Add Lead'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
