'use client'

import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { ContentDialog } from './ContentDialog'
import { ReorderHandle, dragClass, useReorder } from './reorder'
import { cn } from '@/lib/utils'
import { useAdminData, type ContentRow } from './api'

import { Button } from '@/components/ui/button'
import { StatusChip } from '@/components/site/StatusChip'

export function AdminAILab() {
  const { data: rows, mutate } = useAdminData<ContentRow[]>('/api/admin/content?kind=experiment', [])
  const reorder = useReorder('experiment', rows, mutate)
  const [editing, setEditing] = useState<ContentRow | 'new' | null>(null)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          These cards appear under &ldquo;Currently running in the lab&rdquo; on the AI Lab page. Drag the grip to change their order.
        </p>
        <Button size="sm" className="cta-glow h-9" onClick={() => setEditing('new')}>
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
          Add Experiment
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {reorder.ordered.map((row) => (
          <div key={row.slug} {...reorder.itemProps(row.slug)} className={cn('card-hover rounded-xl border bg-card p-5', dragClass(reorder.state(row.slug)))}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <ReorderHandle reorder={reorder} slug={row.slug} title={String(row.data.title)} className="-ml-2 -mt-1" />
              <h5 className="mr-auto font-display text-lg leading-snug">
                <button type="button" className="text-left hover:text-primary hover:underline" onClick={() => setEditing(row)}>
                  {String(row.data.title)}
                </button>
              </h5>
              <StatusChip status={row.published ? 'Published' : 'Draft'} />
            </div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{String(row.data.description || '')}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {((row.data.tags as string[]) ?? []).map((tag) => (
                <span key={tag} className="rounded-md border border-border bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">{tag}</span>
              ))}
              <div className="ml-auto flex gap-1">
                <Button size="sm" variant="ghost" className="h-8" onClick={() => setEditing(row)}>
                  <Pencil className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Edit
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-destructive"
                  onClick={() => {
                    if (confirm(`Delete "${row.data.title}" permanently?`))
                      mutate(`/api/admin/content?kind=experiment&slug=${encodeURIComponent(row.slug)}`, 'DELETE', undefined, 'Experiment deleted')
                  }}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </div>
          </div>
        ))}
        {rows.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground md:col-span-2">
            No experiments yet. Add one to show it on the AI Lab page.
          </p>
        ) : null}
      </div>

      {editing ? (
        <ContentDialog kind="experiment" row={editing === 'new' ? null : editing} nextSort={rows.length} mutate={mutate} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  )
}
