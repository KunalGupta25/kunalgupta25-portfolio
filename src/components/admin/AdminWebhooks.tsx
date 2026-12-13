'use client'

import { useState } from 'react'
import { Plus, Send, Webhook as WebhookIcon } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { StatusChip } from '@/components/site/StatusChip'
import { WEBHOOK_EVENTS } from '@/lib/site-types'
import { cn } from '@/lib/utils'
import { adminFetch, ago, selectClass, useAdminData, type Webhook, type WebhookLog } from './api'

interface Form { id?: number; name: string; event: string; url: string; secret: string; enabled: boolean; hasSecret: boolean; clearSecret: boolean }
const blank: Form = { name: '', event: 'booking.created', url: '', secret: '', enabled: true, hasSecret: false, clearSecret: false }
const eventLabel = (value: string) => WEBHOOK_EVENTS.find((e) => e.value === value)?.label ?? value
const PRESETS = [
  { name: 'Schedule consultation (calendar + email + Discord)', event: 'booking.created' },
  { name: 'Contact form email and reply record', event: 'contact.created' },
  { name: 'Project brief alert', event: 'brief.created' },
]

export function AdminWebhooks() {
  const hooks = useAdminData<Webhook[]>('/api/admin/webhooks', [])
  const log = useAdminData<WebhookLog[]>('/api/admin/webhook-log', [])
  const [form, setForm] = useState<Form | null>(null)
  const [testing, setTesting] = useState<number | null>(null)
  const patch = (p: Partial<Form>) => form && setForm({ ...form, ...p })
  const origin = typeof window === 'undefined' ? '' : window.location.origin

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form) return
    if (await hooks.mutate('/api/admin/webhooks', 'POST', form, 'Webhook saved')) setForm(null)
  }
  const test = async (hook: Webhook) => {
    setTesting(hook.id)
    try {
      await adminFetch('/api/admin/webhook-test', 'POST', { id: hook.id })
      toast.success(`${hook.name}: test delivered`)
    } catch (error) {
      toast.error((error as Error).message)
    }
    setTesting(null)
    hooks.reload()
    log.reload()
  }

  const retry = async () => {
    try {
      const { retried } = await adminFetch('/api/admin/webhook-retry', 'POST', {}) as { retried: number }
      toast.success(retried ? `Retried ${retried} failed ${retried === 1 ? 'delivery' : 'deliveries'}` : 'Nothing to retry')
    } catch (error) {
      toast.error((error as Error).message)
    }
    hooks.reload()
    log.reload()
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <h4 className="font-display text-xl">Webhooks (n8n and other tools)</h4>
            <p className="mt-1 text-sm text-muted-foreground">
              Each slot sends a JSON POST to your URL when something happens on the site. Add as many as you need, for example one n8n workflow that
              creates a calendar event, emails the client and pings Discord when a call is booked.
            </p>
          </div>
          <Button size="sm" className="cta-glow h-9" onClick={() => setForm(blank)}>
            <Plus className="mr-2 h-4 w-4" aria-hidden="true" />Add webhook
          </Button>
        </div>

        {hooks.data.length === 0 ? (
          <div className="mt-4 rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
            <p>No webhooks yet. Start from an example:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <Button key={p.event} size="sm" variant="outline" onClick={() => setForm({ ...blank, ...p })}>{p.name}</Button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {hooks.data.map((hook) => (
              <li key={hook.id} className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-semibold"><WebhookIcon className="h-4 w-4 text-primary" aria-hidden="true" />{hook.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Fires on: {eventLabel(hook.event)}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground" title={hook.url}>{hook.url}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {hook.lastStatus ? <StatusChip status={hook.lastStatus === 'OK' ? 'Active' : 'Failed'} /> : <span className="text-xs text-muted-foreground">Never run</span>}
                    {hook.lastRun ? <span className="text-xs text-muted-foreground">{ago(hook.lastRun)}</span> : null}
                    <label className="flex items-center gap-1.5 text-xs">
                      <input type="checkbox" checked={Boolean(hook.enabled)} onChange={(e) => hooks.mutate('/api/admin/webhooks', 'POST', { ...hook, enabled: e.target.checked })} />
                      On
                    </label>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap gap-1">
                  <Button size="sm" variant="outline" className="h-8" disabled={testing === hook.id} onClick={() => test(hook)}>
                    <Send className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />{testing === hook.id ? 'Sending…' : 'Send test'}
                  </Button>
                  <Button size="sm" variant="ghost" className="h-8" onClick={() => setForm({ ...hook, secret: '', enabled: Boolean(hook.enabled), clearSecret: false })}>Edit</Button>
                  <Button size="sm" variant="ghost" className="h-8 text-destructive"
                    onClick={() => confirm(`Delete webhook "${hook.name}"?`) && hooks.mutate(`/api/admin/webhooks?id=${hook.id}`, 'DELETE', undefined, 'Webhook deleted')}>Delete</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-xl border bg-card p-5 text-sm">
        <h4 className="font-display text-xl">Replying back from n8n</h4>
        <p className="mt-1 text-muted-foreground">
          To record a reply or change a status, have n8n POST to <code className="rounded bg-muted px-1">{origin}/api/hooks/inbound</code> with the header{' '}
          <code className="rounded bg-muted px-1">Authorization: Bearer &lt;INBOUND_WEBHOOK_KEY&gt;</code> and a body like:
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-muted p-3 text-xs">{`{ "action": "lead.update", "id": 12, "status": "Contacted", "note": "Replied by email" }`}</pre>
        <p className="mt-2 text-xs text-muted-foreground">Write: lead.update, booking.update (status Confirmed or Cancelled), invoice.update, booking.reminded, booking.followed, invoice.reminded. Read: bookings.upcoming, bookings.finished, invoices.overdue, digest. INBOUND_WEBHOOK_READ_KEY, if set, can only read.</p>
      </div>

      <div className="rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="font-display text-xl">Recent deliveries</h4>
          <Button type="button" size="sm" variant="outline" onClick={retry}>Retry failed</Button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">A failed delivery is retried after 1, 5, 30, 120 and 360 minutes.</p>
        {log.data.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Nothing sent yet.</p> : (
          <ul className="mt-3 divide-y text-sm">
            {log.data.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                <span><span className={cn('font-medium', entry.ok ? '' : 'text-destructive')}>{entry.ok ? 'Delivered' : 'Failed'}</span> · {entry.name} · <span className="text-muted-foreground">{entry.event}</span></span>
                <span className="text-xs text-muted-foreground" title={entry.detail}>{ago(entry.created)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={Boolean(form)} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form?.id ? 'Edit webhook' : 'Add webhook'}</DialogTitle>
            <DialogDescription>Paste the Production URL of an n8n Webhook node (or any URL that accepts a JSON POST).</DialogDescription>
          </DialogHeader>
          {form ? (
            <form onSubmit={save} className="space-y-4">
              <div className="space-y-1.5"><Label htmlFor="wh-name">Name</Label><Input id="wh-name" required value={form.name} onChange={(e) => patch({ name: e.target.value })} placeholder="e.g. Consultation calendar workflow" /></div>
              <div className="space-y-1.5">
                <Label htmlFor="wh-event">Trigger</Label>
                <select id="wh-event" className={cn(selectClass, 'w-full')} value={form.event} onChange={(e) => patch({ event: e.target.value })}>
                  {WEBHOOK_EVENTS.map((e) => <option key={e.value} value={e.value}>{e.label}</option>)}
                </select>
                <p className="text-xs text-muted-foreground">{WEBHOOK_EVENTS.find((e) => e.value === form.event)?.hint}</p>
              </div>
              <div className="space-y-1.5"><Label htmlFor="wh-url">Webhook URL</Label><Input id="wh-url" required value={form.url} onChange={(e) => patch({ url: e.target.value })} placeholder="https://n8n.example.com/webhook/…" /></div>
              <div className="space-y-1.5">
                <Label htmlFor="wh-secret">Secret (optional)</Label>
                <Input id="wh-secret" value={form.secret} onChange={(e) => patch({ secret: e.target.value })}
                  placeholder={form.hasSecret ? 'A secret is saved. Type to replace it.' : 'Signs each request (x-webhook-signature)'} />
                {form.hasSecret ? <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.clearSecret} onChange={(e) => patch({ clearSecret: e.target.checked })} />Remove the saved secret</label> : null}
              </div>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.enabled} onChange={(e) => patch({ enabled: e.target.checked })} />Enabled</label>
              <DialogFooter><Button type="submit">Save webhook</Button></DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}
