'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { projectCategories } from '@/content/projects'
import { EXPERIMENT_GRADIENTS } from '@/content/experiments'
import type { ContentRow, Mutate } from './api'
import { FieldList, fromForm, toForm, type Field } from './fields'

const slugField: Field = { key: 'slug', label: 'Web address (leave empty to use the title)' }
const title: Field = { key: 'title', label: 'Title' }
const list = (key: string, label: string): Field => ({ key, label, type: 'list' })
const long = (key: string, label: string): Field => ({ key, label, type: 'long' })
const text = (key: string, label: string): Field => ({ key, label })

const schemas: Record<string, Field[]> = {
  project: [
    title, slugField, { key: 'image', label: 'Thumbnail image', type: 'image' }, {
      key: 'previewMode', label: 'Project preview (pick one)', type: 'select', options: ['media', 'embed'],
      labels: { media: 'Media gallery: screenshots and demo video', embed: 'Embedded website: live preview from a link' },
    },
    { key: 'gallery', label: 'Screenshots and demo video', type: 'gallery', showIf: (f) => f.previewMode !== 'embed' },
    { key: 'previewUrl', label: 'Preview link (https://…): the site is shown inside the project page', showIf: (f) => f.previewMode === 'embed' },
    text('subtitle', 'Subtitle'), long('description', 'Short description'),
    { key: 'category', label: 'Category', type: 'select', options: projectCategories },
    { key: 'featured', label: 'Show on home and recruiter pages', type: 'check' },
    list('tags', 'Tags'), list('stack', 'Tech stack'), text('timeline', 'Timeline'), text('role', 'Your role'),
    text('liveUrl', 'Live site URL'), text('codeUrl', 'Source code URL'),
    long('overview', 'Overview'), long('challenge', 'Challenge'), list('challengePoints', 'Challenge points'),
    long('solution', 'Solution'), list('solutionPoints', 'Solution points'),
    { key: 'flow', label: 'Architecture steps', type: 'rows', columns: ['label', 'detail'] },
    { key: 'metrics', label: 'Results', type: 'rows', columns: ['value', 'label'] },
    text('glyph', 'Cover text'), text('coverGradient', 'Cover gradient classes'),
  ],
  post: [
    title, slugField, { key: 'image', label: 'Cover image', type: 'image' }, long('excerpt', 'Excerpt'), text('category', 'Category'), text('date', 'Date'),
    text('readTime', 'Read time (leave empty to estimate)'),
    { key: 'editorsPick', label: "Editor's pick", type: 'check' },
    { key: 'featured', label: 'Featured badge', type: 'check' },
    long('overview', 'Introduction'), { key: 'body', label: 'Body', type: 'sections' },
    list('tags', 'Tags'), text('publishAt', 'Schedule date (YYYY-MM-DD)'), list('whatYouLearn', "What you'll learn"), text('flowTitle', 'Step list title'), list('flowSteps', 'Step list'),
    list('lessons', 'Lessons learned'), text('glyph', 'Cover text'), text('gradient', 'Cover gradient classes'),
  ],
  automation: [
    title, slugField, { key: 'image', label: 'Cover image', type: 'image' }, text('tagline', 'Tagline'), text('category', 'Category chip (admin)'), long('summary', 'Summary'), list('tools', 'Tools'),
    { key: 'metrics', label: 'Results', type: 'rows', columns: ['value', 'label'] },
    { key: 'workflow', label: 'Workflow steps', type: 'rows', columns: ['label', 'detail'] },
    list('inputs', 'Inputs'), list('outputs', 'Outputs'), list('benefits', 'Benefits'),
    text('glyph', 'Cover text'), text('gradient', 'Cover gradient classes'),
  ],
}

schemas.experiment = [
  title, slugField, { key: 'image', label: 'Cover image (optional)', type: 'image' }, list('tags', 'Tags (one per line)'),
  long('description', 'Description'), text('href', 'Link (#/projects/your-project, #/blog or https://…)'),
  text('glyph', 'Cover text, for example <agent/>'), { key: 'gradient', label: 'Cover colour', type: 'select', options: EXPERIMENT_GRADIENTS },
]

const names = { project: 'project', post: 'post', automation: 'automation', experiment: 'experiment' }

interface Props {
  kind: keyof typeof names
  row: ContentRow | null
  nextSort: number
  mutate: Mutate
  onClose: () => void
}

/** Add or edit every field of one project, post or automation. */
export function ContentDialog({ kind, row, nextSort, mutate, onClose }: Props) {
  const fields = schemas[kind]
  const [form, setForm] = useState(() => toForm(fields, { ...(row?.data ?? {}), slug: row?.slug ?? '' }))
  const [published, setPublished] = useState(row?.published ?? false)
  const [sort, setSort] = useState(row?.sort ?? nextSort)
  const [runUrl, setRunUrl] = useState(row?.hook?.url ?? '')

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const body = {
      kind,
      originalSlug: row?.slug ?? '',
      published,
      sort,
      data: fromForm(fields, form),
      ...(kind === 'automation' ? { runUrl } : {}),
    }
    if (await mutate('/api/admin/content', 'POST', body, 'Saved')) onClose()
  }

  const remove = async () => {
    if (!row || !confirm(`Delete "${row.data.title}" permanently?`)) return
    if (await mutate(`/api/admin/content?kind=${kind}&slug=${encodeURIComponent(row.slug)}`, 'DELETE', undefined, 'Deleted')) onClose()
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{row ? `Edit ${names[kind]}` : `Add ${names[kind]}`}</DialogTitle>
          <DialogDescription>Only published items appear on the site.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="space-y-4">
          <FieldList fields={fields} form={form} onChange={setForm} />
          {kind === 'automation' ? (
            <label className="block space-y-1.5 text-sm font-medium">
              Run webhook URL (private; used by &quot;Run now&quot;)
              <input className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal" value={runUrl}
                onChange={(e) => setRunUrl(e.target.value)} placeholder="https://your-n8n/webhook/…" />
            </label>
          ) : null}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={published} onChange={(e) => setPublished(e.target.checked)} />
            Published (visible on the site)
          </label>
          <label className="flex items-center gap-2 text-sm">
            Order
            <input type="number" className="h-9 w-20 rounded-md border bg-background px-2" value={sort}
              onChange={(e) => setSort(Math.trunc(Number(e.target.value)) || 0)} />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Save</Button>
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            {row ? (
              <Button type="button" variant="ghost" className="ml-auto text-destructive" onClick={remove}>Delete</Button>
            ) : null}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
