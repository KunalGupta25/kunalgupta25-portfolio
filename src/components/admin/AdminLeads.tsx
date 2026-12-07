'use client'

import { useMemo, useState } from 'react'
import { LEAD_STATUSES as STATUSES } from '@/lib/site-types'
import { ago, rupees, useAdminData, type Lead } from './api'
import { LeadDialog } from './LeadDialog'
import { Pencil, Trash2, UserPlus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { StatusChip } from '@/components/site/StatusChip'
import { cn } from '@/lib/utils'

const LEAD_STATUSES = STATUSES
const money = (value: number | null) => (value == null ? '₹—' : rupees(value))

export function AdminLeads() {
  const { data: leads, mutate } = useAdminData<Lead[]>('/api/admin/leads', [])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [filter, setFilter] = useState('All')
  const selected = leads.find((l) => l.id === selectedId)
  const [open, setOpen] = useState(false)

  const counts = useMemo(() => {
    const map = new Map<string, number>()
    map.set('All', leads.length)
    for (const s of LEAD_STATUSES) map.set(s, leads.filter((l) => l.status === s).length)
    return map
  }, [leads])

  const visible = filter === 'All' ? leads : leads.filter((l) => l.status === filter)

  const actions = (lead: Lead) => (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => setSelectedId(lead.id)}><Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />Edit</Button>
      <Button variant="ghost" size="sm" className="h-8 px-2 text-destructive"
        onClick={() => confirm(`Delete the lead from ${lead.name}?`) && mutate(`/api/admin/leads?id=${lead.id}`, 'DELETE', undefined, 'Lead deleted')}>
        <Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />Delete
      </Button>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Filter chips + Add Lead */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter leads by status">
          {(['All', ...LEAD_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              aria-pressed={filter === status}
              onClick={() => setFilter(status)}
              className={cn(
                'min-h-[36px] rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors',
                filter === status
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              {status} ({counts.get(status) ?? 0})
            </button>
          ))}
        </div>

        <Button size="sm" className="cta-glow h-9" onClick={() => setOpen(true)}>
          <UserPlus className="mr-2 h-4 w-4" aria-hidden="true" />
          Add Lead
        </Button>
      </div>

      {/* Desktop table */}
      <div className="hidden rounded-xl border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Company</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Value</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Activity</TableHead>
              <TableHead className="w-[1%]"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((lead) => (
              <TableRow key={lead.id}>
                <TableCell className="font-medium">
                  <button type="button" className="text-left hover:text-primary hover:underline" onClick={() => setSelectedId(lead.id)}>
                    {lead.name}
                  </button>
                  {lead.phone ? <span className="block text-xs font-normal text-muted-foreground">{lead.phone}</span> : null}
                </TableCell>
                <TableCell>{lead.company || '—'}</TableCell>
                <TableCell>{lead.service || '—'}</TableCell>
                <TableCell className="font-semibold">{money(lead.value)}</TableCell>
                <TableCell>
                  <select aria-label={`Status of ${lead.name}`} className="h-8 rounded-md border bg-background px-1.5 text-xs"
                    value={lead.status} onChange={(e) => mutate('/api/admin/leads', 'PATCH', { id: lead.id, status: e.target.value })}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </TableCell>
                <TableCell className="text-muted-foreground">{ago(lead.updated || lead.created)}</TableCell>
                <TableCell>{actions(lead)}</TableCell>
              </TableRow>
            ))}
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  No leads with this status yet.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>

      {/* Mobile stacked cards */}
      <div className="space-y-3 md:hidden">
        {visible.map((lead) => (
          <div key={lead.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <button type="button" className="text-sm font-semibold hover:underline" onClick={() => setSelectedId(lead.id)}>
                  {lead.name}
                </button>
                <p className="text-xs text-muted-foreground">
                  {[lead.company, lead.service].filter(Boolean).join(' · ')}
                </p>
              </div>
              <StatusChip status={lead.status} />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-sm">
              <span className="font-semibold">{money(lead.value)}</span>
              <span className="text-xs text-muted-foreground">{ago(lead.updated || lead.created)}</span>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <select aria-label={`Status of ${lead.name}`} className="h-8 rounded-md border bg-background px-1.5 text-xs"
                value={lead.status} onChange={(e) => mutate('/api/admin/leads', 'PATCH', { id: lead.id, status: e.target.value })}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              {actions(lead)}
            </div>
          </div>
        ))}
        {visible.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            No leads with this status yet.
          </p>
        ) : null}
      </div>

      <LeadDialog open={open} onOpenChange={setOpen} mutate={mutate} />
      <LeadDialog lead={selected} open={Boolean(selected)} onOpenChange={(o) => !o && setSelectedId(null)} mutate={mutate} />
    </div>
  )
}
