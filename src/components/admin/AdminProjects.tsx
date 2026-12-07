'use client'

import { useMemo, useState } from 'react'
import { Eye, EyeOff, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ContentDialog } from './ContentDialog'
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
  const projects = useMemo(
    () => rows.map((row) => ({
      id: row.slug,
      title: String(row.data.title),
      category: String(row.data.category),
      featured: Boolean(row.data.featured),
      status: row.published ? 'Published' : 'Draft',
      updated: shortDate(row.updated),
      row,
    })),
    [rows],
  )
  const [filter, setFilter] = useState<Filter>('All')
  const [query, setQuery] = useState('')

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

  const toggleFeatured = (id: string, title: string) => {
    const row = rows.find((r) => r.slug === id)
    if (!row) return
    const featured = !row.data.featured
    mutate('/api/admin/content', 'POST',
      { kind: 'project', originalSlug: row.slug, data: { ...row.data, featured }, published: row.published, sort: row.sort },
      featured ? `Featured: ${title}` : `Unfeatured: ${title}`)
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

      {/* Desktop table */}
      <div className="hidden rounded-xl border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Project</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Featured</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((project) => (
              <TableRow key={project.id}>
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
                    onClick={() => toggleFeatured(project.id, project.title)}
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
                  <StatusChip status={project.status} />
                </TableCell>
                <TableCell className="text-muted-foreground">{project.updated}</TableCell>
                <TableCell>{actions(project.row)}</TableCell>
              </TableRow>
            ))}
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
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
          <div key={project.id} className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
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
              onClick={() => toggleFeatured(project.id, project.title)}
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
