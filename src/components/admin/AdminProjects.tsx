'use client'

import { useMemo, useState } from 'react'
import { Briefcase, Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ContentDialog } from './ContentDialog'
import { ReorderHandle, dragClass, useReorder } from './reorder'
import { shortDate, useAdminData, type ContentRow } from './api'

import { Input } from '@/components/ui/input'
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

type Filter = 'All' | 'Published' | 'Draft'

export function AdminProjects() {
  const { data: rows, mutate } = useAdminData<ContentRow[]>('/api/admin/content?kind=project', [])
  const [editing, setEditing] = useState<ContentRow | 'new' | null>(null)
  const [filter, setFilter] = useState<Filter>('All')
  const [query, setQuery] = useState('')
  const reorder = useReorder('project', rows, mutate, filter === 'All' && !query.trim())
  const projects = useMemo(
    () => reorder.ordered.map((row) => ({
      id: row.slug,
      title: String(row.data.title),
      category: String(row.data.category),
      featured: Boolean(row.data.featured),
      recruiter: Boolean(row.data.recruiter),
      status: row.published ? 'Published' : 'Draft',
      updated: shortDate(row.updated),
      row,
    })),
    [reorder.ordered],
  )

  const counts = useMemo(
    () => ({
      All: projects.length,
      Published: projects.filter((p) => p.status === 'Published').length,
      Draft: projects.filter((p) => p.status === 'Draft').length,
    }),
    [projects],
  )

  const visible = projects.filter((p) => {
    const matchesFilter = filter === 'All' || p.status === filter
    const q = query.trim().toLowerCase()
    const matchesQuery =
      !q || p.title.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)
    return matchesFilter && matchesQuery
  })

  const toggleFlag = (id: string, title: string, key: 'featured' | 'recruiter') => {
    const row = rows.find((r) => r.slug === id)
    if (!row) return
    const on = !row.data[key]
    const label = key === 'featured' ? 'Featured' : 'On Recruiters page'
    mutate('/api/admin/content', 'POST',
      { kind: 'project', originalSlug: row.slug, data: { ...row.data, [key]: on }, published: row.published, sort: row.sort },
      on ? `${label}: ${title}` : `Removed from ${label.toLowerCase()}: ${title}`)
  }

  const togglePublished = (row: ContentRow) =>
    mutate('/api/admin/content', 'POST',
      { kind: 'project', originalSlug: row.slug, data: row.data, published: !row.published, sort: row.sort },
      row.published ? `Unpublished: ${row.data.title}` : `Published: ${row.data.title}`)
  const remove = (row: ContentRow) => {
    if (confirm(`Delete "${row.data.title}" permanently?`))
      mutate(`/api/admin/content?kind=project&slug=${encodeURIComponent(row.slug)}`, 'DELETE', undefined, 'Project deleted')
  }
  const actions = (row: ContentRow) => (
    <div className="flex flex-wrap items-center gap-1">
      <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => setEditing(row)}><Pencil className="mr-1 h-3.5 w-3.5" aria-hidden="true" />Edit</Button>
      <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => togglePublished(row)}>
        {row.published ? <EyeOff className="mr-1 h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="mr-1 h-3.5 w-3.5" aria-hidden="true" />}
        {row.published ? 'Unpublish' : 'Publish'}
      </Button>
      <Button variant="ghost" size="sm" className="h-8 px-2 text-destructive" onClick={() => remove(row)}><Trash2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />Delete</Button>
    </div>
  )

  return (
    <div className="space-y-4">
      {/* Counts chips + search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter projects by status">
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
        <div className="flex w-full items-center gap-2 sm:w-auto">
        <div className="relative w-full max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            aria-label="Search projects"
            className="pl-9"
          />
        </div>
        <Button size="sm" className="cta-glow h-9 shrink-0" onClick={() => setEditing('new')}>
          <Plus className="mr-2 h-4 w-4" aria-hidden="true" />
          Add Project
        </Button>
        </div>
      </div>

      {reorder.enabled && rows.length > 1 ? (
        <p className="text-xs text-muted-foreground">Drag the grip (or use the arrows) to change the order projects appear on the site.</p>
      ) : (
        <p className="text-xs text-muted-foreground">Clear the search and show All to reorder projects.</p>
      )}

      {/* Desktop table */}
      <div className="hidden rounded-xl border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              {reorder.enabled ? <TableHead className="w-14"><span className="sr-only">Order</span></TableHead> : null}
              <TableHead>Project</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead>Recruiters</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((project) => (
              <TableRow key={project.id} {...reorder.itemProps(project.id)} className={dragClass(reorder.state(project.id))}>
                {reorder.enabled ? <TableCell className="w-14 pr-0"><ReorderHandle reorder={reorder} slug={project.id} title={project.title} /></TableCell> : null}
                <TableCell className="font-medium">
                  <button type="button" className="text-left hover:text-primary hover:underline" onClick={() => setEditing(project.row)}>
                    {project.title}
                  </button>
                </TableCell>
                <TableCell>{project.category}</TableCell>
                <TableCell>
                  <button
                    type="button"
                    aria-pressed={project.featured}
                    aria-label={`${project.featured ? 'Unfeature' : 'Feature'} ${project.title}`}
                    onClick={() => toggleFlag(project.id, project.title, 'featured')}
                    className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-muted"
                  >
                    <Star
                      className={cn(
                        'h-4 w-4',
                        project.featured
                          ? 'fill-brass text-brass dark:fill-celadon dark:text-celadon'
                          : 'text-muted-foreground',
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </TableCell>
                <TableCell>
                  <button
                    type="button"
                    aria-pressed={project.recruiter}
                    aria-label={`${project.recruiter ? 'Remove from' : 'Add to'} Recruiters page: ${project.title}`}
                    title="Show on the Recruiters page"
                    onClick={() => toggleFlag(project.id, project.title, 'recruiter')}
                    className="flex h-9 w-9 items-center justify-center rounded-lg transition-colors hover:bg-muted"
                  >
                    <Briefcase className={cn('h-4 w-4', project.recruiter ? 'fill-pine/25 text-pine dark:fill-celadon/25 dark:text-celadon' : 'text-muted-foreground')} aria-hidden="true" />
                  </button>
                </TableCell>
                <TableCell>
                  <StatusChip status={project.status} />
                </TableCell>
                <TableCell className="text-muted-foreground">{project.updated}</TableCell>
                <TableCell>{actions(project.row)}</TableCell>
              </TableRow>
            ))}
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-muted-foreground">
                  No projects match your filters.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>

      {/* Mobile stacked cards */}
      <div className="space-y-3 md:hidden">
        {visible.map((project) => (
          <div key={project.id} {...reorder.itemProps(project.id)} className={cn('rounded-xl border bg-card p-4', dragClass(reorder.state(project.id)))}>
            <div className="flex items-start justify-between gap-2">
              <ReorderHandle reorder={reorder} slug={project.id} title={project.title} className="-ml-2" />
              <div className="mr-auto">
                <button type="button" className="text-left text-sm font-semibold hover:underline" onClick={() => setEditing(project.row)}>
                  {project.title}
                </button>
                <p className="text-xs text-muted-foreground">
                  {project.category} · Updated {project.updated}
                </p>
              </div>
              <StatusChip status={project.status} />
            </div>
            <button
              type="button"
              aria-pressed={project.featured}
              onClick={() => toggleFlag(project.id, project.title, 'featured')}
              className={cn(
                'mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors',
                project.featured
                  ? 'border-brass/40 bg-brass/10 text-brass dark:text-celadon'
                  : 'border-border text-muted-foreground',
              )}
            >
              <Star
                className={cn('h-3.5 w-3.5', project.featured && 'fill-brass')}
                aria-hidden="true"
              />
              {project.featured ? 'Featured' : 'Not featured'}
            </button>
            <button
              type="button"
              aria-pressed={project.recruiter}
              onClick={() => toggleFlag(project.id, project.title, 'recruiter')}
              className={cn(
                'ml-2 mt-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors',
                project.recruiter ? 'border-pine/40 bg-pine/10 text-pine dark:text-celadon' : 'border-border text-muted-foreground',
              )}
            >
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              {project.recruiter ? 'On Recruiters page' : 'Not on Recruiters page'}
            </button>
            <div className="mt-2">{actions(project.row)}</div>
          </div>
        ))}
        {visible.length === 0 ? (
          <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
            No projects match your filters.
          </p>
        ) : null}
      </div>

      {editing ? (
        <ContentDialog kind="project" row={editing === 'new' ? null : editing} nextSort={rows.length} mutate={mutate} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  )
}
