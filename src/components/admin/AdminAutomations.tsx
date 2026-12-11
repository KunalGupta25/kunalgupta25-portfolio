'use client'

import { useMemo, useState } from 'react'
import { Pencil, Play, Plus, Trash2 } from 'lucide-react'
import { ContentDialog } from './ContentDialog'
import { ReorderHandle, dragClass, useReorder } from './reorder'
import { ago, useAdminData, type ContentRow } from './api'

import { Button } from '@/components/ui/button'
import { StatusChip } from '@/components/site/StatusChip'
import { cn } from '@/lib/utils'

type Filter = 'All' | 'Published' | 'Draft'

export function AdminAutomations() {
  const [filter, setFilter] = useState<Filter>('All')
  const { data: rows, mutate } = useAdminData<ContentRow[]>('/api/admin/content?kind=automation', [])
  const [editing, setEditing] = useState<ContentRow | 'new' | null>(null)
  const reorder = useReorder('automation', rows, mutate, filter === 'All')
  const adminAutomations = useMemo(
    () => reorder.ordered.map((row) => ({
      id: row.slug,
      name: String(row.data.title),
      description: String(row.data.tagline || row.data.summary || ''),
      category: String(row.data.category || 'Automation'),
      status: row.published ? 'Published' : 'Draft',
      runs: row.hook?.runs ? `${row.hook.runs} runs · last ${ago(row.hook.last_run)}` : row.hook?.url ? 'Never run' : 'No webhook set',
      row,
    })),
    [reorder.ordered],
  )

  const counts = useMemo(
    () => ({
      All: adminAutomations.length,
      Published: adminAutomations.filter((a) => a.status === 'Published').length,
      Draft: adminAutomations.filter((a) => a.status === 'Draft').length,
    }),
    [adminAutomations],
  )

  const visible = adminAutomations.filter((a) => filter === 'All' || a.status === filter)

  return (
    <div className="space-y-4">
      {/* Counts chips + Add Automation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter automations by status">
          {(['All', 'Published', 'Draft'] as Filter[]).map((status) => (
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
              {status} ({counts[status]})
            </button>
          ))}
        </div>
        <Button
          size="sm"
          className="cta-glow h-9"
          onClick={() => setEditing('new')}
        >
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
          Add Automation
        </Button>
      </div>

      {/* Automation cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {visible.map((automation) => (
          <div key={automation.id} {...reorder.itemProps(automation.id)} className={cn('card-hover rounded-xl border bg-card p-5', dragClass(reorder.state(automation.id)))}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <ReorderHandle reorder={reorder} slug={automation.id} title={automation.name} className="-ml-2 -mt-1" />
              <h5 className="mr-auto font-display text-lg leading-snug">
                <button type="button" className="text-left hover:text-primary hover:underline" onClick={() => setEditing(automation.row)}>
                  {automation.name}
                </button>
              </h5>
              <StatusChip status={automation.status} />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              {automation.description}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                {automation.category}
              </span>
              <span className="text-xs text-muted-foreground">{automation.runs}</span>
              <div className="ml-auto flex flex-wrap gap-1">
                <Button size="sm" variant="ghost" className="h-8" onClick={() => setEditing(automation.row)}>
                  <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-destructive"
                  onClick={() => {
                    if (confirm(`Delete "${automation.name}" permanently?`))
                      mutate(`/api/admin/content?kind=automation&slug=${encodeURIComponent(automation.row.slug)}`, 'DELETE', undefined, 'Automation deleted')
                  }}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-primary"
                  onClick={() => mutate('/api/admin/run', 'POST', { slug: automation.id }, `Manual run started: ${automation.name}`)}
                >
                  <Play className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Run now
                </Button>
              </div>
            </div>
          </div>
        ))}
        {visible.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground md:col-span-2">
            No automations with this status.
          </p>
        ) : null}
      </div>

      {editing ? (
        <ContentDialog kind="automation" row={editing === 'new' ? null : editing} nextSort={rows.length} mutate={mutate} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  )
}
