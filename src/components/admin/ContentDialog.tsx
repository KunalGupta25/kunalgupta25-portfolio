'use client'

import { useState } from 'react'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { projectCategories } from '@/content/projects'
import { EXPERIMENT_GRADIENTS } from '@/content/experiments'
import type { ContentRow, Mutate } from './api'
import { FieldList, fromForm, toForm, type Field } from './fields'

const slugField: Field = { key: 'slug', label: 'Web address', half: true, hint: 'Leave empty to use the title' }
const title: Field = { key: 'title', label: 'Title', half: true }
const list = (key: string, label: string): Field => ({ key, label, type: 'list' })
const long = (key: string, label: string): Field => ({ key, label, type: 'long' })
const text = (key: string, label: string, half = false): Field => ({ key, label, half })
const image = (label: string): Field => ({ key: 'image', label, type: 'image' })

interface Section { label: string; fields: Field[] }

const sections: Record<string, Section[]> = {
  project: [
    { label: 'Basics', fields: [
      title, slugField, { key: 'category', label: 'Category', type: 'select', options: projectCategories, half: true }, text('subtitle', 'Subtitle', true),
      long('description', 'Short description'), image('Thumbnail image'), list('tags', 'Tags'),
      { key: 'featured', label: 'Featured', type: 'check', hint: 'Show on the home page' },
      { key: 'recruiter', label: 'Recruiters page', type: 'check', hint: 'Show on the Recruiters page' },
    ] },
    { label: 'Preview', fields: [
      {
        key: 'previewMode', label: 'Project preview (pick one)', type: 'select', options: ['media', 'embed'],
        labels: { media: 'Media gallery: screenshots and demo video', embed: 'Embedded website: live preview from a link' },
      },
      { key: 'gallery', label: 'Screenshots and demo video', type: 'gallery', showIf: (f) => f.previewMode !== 'embed' },
      { key: 'previewUrl', label: 'Preview link (https://…)', hint: 'The site is shown inside the project page', showIf: (f) => f.previewMode === 'embed' },
    ] },
    { label: 'Case study', fields: [
      text('role', 'Your role', true), text('timeline', 'Timeline', true), text('liveUrl', 'Live site URL', true), text('codeUrl', 'Source code URL', true),
      list('stack', 'Tech stack'), long('overview', 'Overview'), long('challenge', 'Challenge'), list('challengePoints', 'Challenge points'),
      long('solution', 'Solution'), list('solutionPoints', 'Solution points'),
      { key: 'flow', label: 'Architecture steps', type: 'rows', columns: ['label', 'detail'] },
      { key: 'metrics', label: 'Results', type: 'rows', columns: ['value', 'label'] },
    ] },
    { label: 'Cover', fields: [text('glyph', 'Cover text', true), text('coverGradient', 'Cover gradient classes', true)] },
  ],
  post: [
    { label: 'Basics', fields: [
      title, slugField, text('category', 'Category', true), text('date', 'Date', true), text('readTime', 'Read time (empty to estimate)', true),
      text('publishAt', 'Schedule date (YYYY-MM-DD)', true), long('excerpt', 'Excerpt'), image('Cover image'), list('tags', 'Tags'),
      { key: 'editorsPick', label: "Editor's pick", type: 'check' }, { key: 'featured', label: 'Featured badge', type: 'check' },
    ] },
    { label: 'Content', fields: [long('overview', 'Introduction'), { key: 'body', label: 'Body', type: 'sections' }] },
    { label: 'Extras', fields: [
      list('whatYouLearn', "What you'll learn"), text('flowTitle', 'Step list title'), list('flowSteps', 'Step list'), list('lessons', 'Lessons learned'),
    ] },
    { label: 'Cover', fields: [text('glyph', 'Cover text', true), text('gradient', 'Cover gradient classes', true)] },
  ],
  automation: [
    { label: 'Basics', fields: [
      title, slugField, text('tagline', 'Tagline', true), text('category', 'Category chip (admin)', true),
      long('summary', 'Summary'), image('Cover image'), list('tools', 'Tools'),
    ] },
    { label: 'Workflow', fields: [
      { key: 'workflow', label: 'Workflow steps', type: 'rows', columns: ['label', 'detail'] },
      list('inputs', 'Inputs'), list('outputs', 'Outputs'), list('benefits', 'Benefits'),
      { key: 'metrics', label: 'Results', type: 'rows', columns: ['value', 'label'] },
    ] },
    { label: 'Cover', fields: [text('glyph', 'Cover text', true), text('gradient', 'Cover gradient classes', true)] },
  ],
  experiment: [
    { label: 'Basics', fields: [
      title, slugField, long('description', 'Description'), image('Cover image (optional)'), list('tags', 'Tags (one per line)'),
      text('href', 'Link (/projects/your-project, /blog or https://…)'),
      text('glyph', 'Cover text, for example <agent/>', true), { key: 'gradient', label: 'Cover colour', type: 'select', options: EXPERIMENT_GRADIENTS, half: true },
    ] },
  ],
}

const names = { project: 'project', post: 'post', automation: 'automation', experiment: 'experiment' }

interface Props {
  kind: keyof typeof names
  row: ContentRow | null
  nextSort: number
  mutate: Mutate
  onClose: () => void
}

/** Add or edit every field of one project, post, automation or experiment. */
export function ContentDialog({ kind, row, nextSort, mutate, onClose }: Props) {
  const tabs = sections[kind]
  const fields = tabs.flatMap((t) => t.fields)
  const [form, setForm] = useState(() => toForm(fields, { ...(row?.data ?? {}), slug: row?.slug ?? '' }))
  const [published, setPublished] = useState(row?.published ?? false)
  const [runUrl, setRunUrl] = useState(row?.hook?.url ?? '')
  const [runSecret, setRunSecret] = useState('')
  const [tab, setTab] = useState(0)
  const [saving, setSaving] = useState(false)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    const body = {
      kind,
      originalSlug: row?.slug ?? '',
      published,
      sort: row?.sort ?? nextSort,
      data: fromForm(fields, form),
      ...(kind === 'automation' ? { runUrl, runSecret } : {}),
    }
    const done = await mutate('/api/admin/content', 'POST', body, 'Saved')
    setSaving(false)
    if (done) onClose()
  }

  const remove = async () => {
    if (!row || !confirm(`Delete "${row.data.title}" permanently?`)) return
    if (await mutate(`/api/admin/content?kind=${kind}&slug=${encodeURIComponent(row.slug)}`, 'DELETE', undefined, 'Deleted')) onClose()
  }

  const current = tabs[Math.min(tab, tabs.length - 1)]
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader className="space-y-1 border-b px-6 pb-4 pt-6 text-left">
            <DialogTitle className="font-display text-xl">
              {row ? `Edit ${names[kind]}` : `Add ${names[kind]}`}
              {row ? <span className="ml-2 text-base font-normal text-muted-foreground">{String(row.data.title)}</span> : null}
            </DialogTitle>
            <DialogDescription>Only published items appear on the site. Drafts stay private.</DialogDescription>
          </DialogHeader>

          {tabs.length > 1 ? (
            <div role="tablist" aria-label="Sections" className="flex gap-1 overflow-x-auto border-b px-4 pt-2">
              {tabs.map((t, i) => (
                <button key={t.label} type="button" role="tab" aria-selected={i === tab} onClick={() => setTab(i)}
                  className={cn('-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors',
                    i === tab ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground')}>
                  {t.label}
                </button>
              ))}
            </div>
          ) : null}

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">
            <FieldList fields={current.fields} form={form} onChange={setForm} />
            {kind === 'automation' && current.label === 'Basics' ? (
              <label className="block space-y-1.5 text-sm font-medium">
                Run webhook URL
                <input className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal" value={runUrl}
                  onChange={(e) => setRunUrl(e.target.value)} placeholder="https://your-n8n/webhook/…" />
                <span className="block text-xs font-normal text-muted-foreground">Private. Used by &quot;Run now&quot;.</span>
              </label>
            ) : null}
            {kind === 'automation' && current.label === 'Basics' ? (
              <label className="block space-y-1.5 text-sm font-medium">
                Run webhook secret
                <input type="password" autoComplete="new-password" className="h-10 w-full rounded-md border bg-background px-3 text-sm font-normal" value={runSecret}
                  onChange={(e) => setRunSecret(e.target.value)} />
                <span className="block text-xs font-normal text-muted-foreground">Optional. Signs the request. Leave blank to keep the saved one.</span>
              </label>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t bg-muted/30 px-6 py-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              <Switch checked={published} onCheckedChange={setPublished} aria-label="Published" />
              {published ? 'Published' : 'Draft'}
            </label>
            {row ? (
              <Button type="button" variant="ghost" size="sm" className="text-destructive" onClick={remove}>Delete</Button>
            ) : null}
            <div className="ml-auto flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
