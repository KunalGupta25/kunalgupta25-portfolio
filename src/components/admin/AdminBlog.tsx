'use client'

import { useState } from 'react'
import { Eye, Plus, X } from 'lucide-react'

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { todayIST, type Post } from '@/lib/site-types'
import { MediaEmbed, parseEmbed } from '@/components/site/Media'
import { ContentDialog } from './ContentDialog'
import { ANY_MEDIA, IMAGES, UploadButton } from './upload'
import { fromForm, toForm, type Field } from './fields'
import { postStatus, useAdminData, type ContentRow, type Mutate } from './api'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { StatusChip } from '@/components/site/StatusChip'
import { cn } from '@/lib/utils'

const CATEGORIES = ['AI & ML', 'Development', 'Product', 'Experiments', 'Career']
const TAGS = ['Next.js', 'MCP', 'RAG', 'Automation', 'Career', 'AI Agents']

type Status = 'Published' | 'Draft' | 'Scheduled'
const bodyField: Field[] = [{ key: 'body', label: 'Body', type: 'sections' }]
const toSlug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

export function AdminBlog() {
  const { data: rows, loading, mutate } = useAdminData<ContentRow[]>('/api/admin/content?kind=post', [])
  const [selected, setSelected] = useState<string | null>(null) // null = first post, '' = new post
  const [moreFields, setMoreFields] = useState(false)

  const row = selected === '' ? null : (rows.find((r) => r.slug === selected) ?? rows[0] ?? null)
  const adminPosts = rows.map((r) => ({
    id: r.slug,
    title: String(r.data.title),
    category: String(r.data.category),
    status: postStatus(r),
    views: String(r.views ?? 0),
    date: String(r.data.date),
  }))

  const togglePublished = (r: ContentRow) =>
    mutate('/api/admin/content', 'POST',
      { kind: 'post', originalSlug: r.slug, data: { ...r.data, publishAt: '' }, published: !r.published, sort: r.sort },
      r.published ? `Unpublished: ${r.data.title}` : `Published: ${r.data.title}`)
  const removePost = (r: ContentRow) => {
    if (!confirm(`Delete "${r.data.title}" permanently?`)) return
    mutate(`/api/admin/content?kind=post&slug=${encodeURIComponent(r.slug)}`, 'DELETE', undefined, 'Post deleted').then((done) => {
      if (done) setSelected(null)
    })
  }
  const edit = (r: ContentRow) => {
    setSelected(r.slug)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const rowActions = (r: ContentRow) => (
    <div className="flex flex-wrap items-center gap-1">
      <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => edit(r)}>Edit</Button>
      <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => togglePublished(r)}>{r.published ? 'Unpublish' : 'Publish'}</Button>
      <Button variant="ghost" size="sm" className="h-8 px-2 text-destructive" onClick={() => removePost(r)}>Delete</Button>
    </div>
  )

  if (loading) return <p className="text-sm text-muted-foreground">Loading posts…</p>

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1fr,380px]">
        <PostEditor
          key={row ? `${row.slug}:${row.updated}` : 'new'}
          row={row}
          nextSort={rows.length}
          mutate={mutate}
          onSaved={setSelected}
          onMoreFields={() => setMoreFields(true)}
        />

        {/* Post list */}
        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h4 className="font-display text-xl">Posts</h4>
            <Button size="sm" variant="secondary" className="h-8" onClick={() => setSelected('')}>
              <Plus className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              New post
            </Button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{adminPosts.length} posts total</p>
          <ul className="mt-3 max-h-[560px] space-y-3 overflow-y-auto nice-scrollbar pr-1">
            {adminPosts.map((post) => (
              <li key={post.id}>
                <button
                  type="button"
                  aria-current={post.id === row?.slug ? 'true' : undefined}
                  onClick={() => setSelected(post.id)}
                  className={cn(
                    'w-full rounded-lg border p-3 text-left transition-colors hover:bg-muted',
                    post.id === row?.slug && 'border-primary',
                  )}
                >
                  <p className="text-sm font-medium leading-snug">{post.title}</p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{post.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.views} views</span>
                    <span aria-hidden="true">·</span>
                    <span>{post.date}</span>
                  </p>
                  <div className="mt-2">
                    <StatusChip status={post.status} />
                  </div>
                </button>
                <div className="mt-1">{rowActions(rows.find((r) => r.slug === post.id)!)}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {/* Post list table (desktop) */}
      <div className="hidden rounded-xl border bg-card xl:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Views</TableHead>
              <TableHead>Date</TableHead>
              <TableHead><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {adminPosts.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="max-w-md truncate font-medium"><button type="button" className="hover:text-primary hover:underline" onClick={() => edit(rows.find((r) => r.slug === post.id)!)}>{post.title}</button></TableCell>
                <TableCell>{post.category}</TableCell>
                <TableCell>
                  <StatusChip status={post.status} />
                </TableCell>
                <TableCell>{post.views}</TableCell>
                <TableCell className="text-muted-foreground">{post.date}</TableCell>
                <TableCell>{rowActions(rows.find((r) => r.slug === post.id)!)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {moreFields && row ? (
        <ContentDialog kind="post" row={row} nextSort={rows.length} mutate={mutate} onClose={() => setMoreFields(false)} />
      ) : null}
    </div>
  )
}

interface EditorProps {
  row: ContentRow | null
  nextSort: number
  mutate: Mutate
  onSaved: (slug: string | null) => void
  onMoreFields: () => void
}

function PostEditor({ row, nextSort, mutate, onSaved, onMoreFields }: EditorProps) {
  const data = (row?.data ?? {}) as Partial<Post>
  const [title, setTitle] = useState(data.title ?? '')
  const [slug, setSlug] = useState(row?.slug ?? '')
  const [status, setStatus] = useState<Status>(row ? postStatus(row) : 'Draft')
  const [schedule, setSchedule] = useState(data.publishAt ?? '')
  const [excerpt, setExcerpt] = useState(data.excerpt ?? '')
  const [categories, setCategories] = useState<string[]>([data.category || CATEGORIES[0]])
  const [tags, setTags] = useState<string[]>(data.tags ?? [])
  const [body, setBody] = useState(() => String(toForm(bodyField, data as Record<string, unknown>).body))
  const [preview, setPreview] = useState(false)
  const [image, setImage] = useState(data.image ?? '')
  const allCategories = [...new Set([...CATEGORIES, ...categories])]
  const allTags = [...new Set([...TAGS, ...tags])]
  const sections = fromForm(bodyField, { body }).body as Post['body']

  const save = async () => {
    const scheduled = status === 'Scheduled' && schedule > todayIST()
    const result = await mutate(
      '/api/admin/content',
      'POST',
      {
        kind: 'post',
        originalSlug: row?.slug ?? '',
        published: status !== 'Draft',
        sort: row?.sort ?? nextSort,
        data: {
          ...data,
          title,
          image,
          slug: slug || toSlug(title),
          excerpt,
          category: categories[0],
          tags,
          body: sections,
          publishAt: status === 'Scheduled' ? schedule : '',
        },
      },
      status === 'Draft' ? 'Draft saved' : scheduled ? `Scheduled for ${schedule}` : `Post published: ${title}`,
    )
    if (result) onSaved(String(result.slug))
  }

  const remove = async () => {
    if (!row || !confirm(`Delete "${data.title}" permanently?`)) return
    if (await mutate(`/api/admin/content?kind=post&slug=${encodeURIComponent(row.slug)}`, 'DELETE', undefined, 'Deleted')) onSaved(null)
  }

  return (
    <>
    {/* Editor panel */}
    <div className="space-y-4 rounded-xl border bg-card p-5">
      <div className="flex items-center justify-between">
        <h4 className="font-display text-xl">{row ? 'Edit Blog Post' : 'New Blog Post'}</h4>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="secondary"
            className="h-9"
            onClick={() => setPreview(true)}
          >
            <Eye className="mr-2 h-4 w-4" aria-hidden="true" />
            Preview
          </Button>
          {row ? (
            <Button
              size="sm"
              variant="outline"
              className="h-9"
              onClick={() =>
                mutate('/api/admin/content', 'POST',
                  { kind: 'post', originalSlug: row.slug, data: { ...row.data, publishAt: '' }, published: !row.published, sort: row.sort },
                  row.published ? 'Post unpublished' : 'Post published')
              }
            >
              {row.published ? 'Unpublish' : 'Publish now'}
            </Button>
          ) : null}
          <Button
            size="sm"
            className="cta-glow h-9"
            disabled={!title.trim() || (status === 'Scheduled' && !schedule)}
            onClick={save}
          >
            {status === 'Draft' ? 'Save draft' : status === 'Scheduled' ? 'Schedule' : 'Publish'}
          </Button>
        </div>
      </div>

      <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="post-title">Title</Label>
            <Input id="post-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="post-slug">Slug</Label>
            <Input id="post-slug" value={slug} onChange={(e) => setSlug(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="post-status">Status</Label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as Status)}
            >
              <SelectTrigger id="post-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Published">Published</SelectItem>
                <SelectItem value="Draft">Draft</SelectItem>
                <SelectItem value="Scheduled">Scheduled</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="post-schedule">Schedule date</Label>
            <Input
              id="post-schedule"
              type="date"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Used when status is Scheduled. The post appears on that date (India time).
            </p>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="post-excerpt">Excerpt</Label>
            <Textarea
              id="post-excerpt"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              rows={2}
            />
          </div>

          {/* Categories chips */}
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Category</Label>
            <div className="flex flex-wrap gap-2">
              {allCategories.map((c) => {
                const active = categories.includes(c)
                return (
                  <button
                    key={c}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategories([c])}
                    className={cn(
                      'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {c}
                    {active ? <X className="h-3 w-3" aria-hidden="true" /> : null}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Tags chips */}
          <div className="space-y-1.5 sm:col-span-2">
            <Label>Tags</Label>
            <div className="flex flex-wrap gap-2">
              {allTags.map((t) => {
                const active = tags.includes(t)
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTags(active ? tags.filter((v) => v !== t) : [...tags, t])}
                    className={cn(
                      'inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
                      active
                        ? 'border-primary bg-primary/10 text-primary'
                        : 'border-border text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    {t}
                    {active ? <X className="h-3 w-3" aria-hidden="true" /> : null}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="post-image">Cover image</Label>
            <div className="flex items-center gap-2">
              {image ? (
                <img src={image} alt="" className="h-9 w-9 rounded border object-cover" />
              ) : null}
              <Input id="post-image" value={image} onChange={(e) => setImage(e.target.value)} />
              <UploadButton accept={IMAGES} onDone={setImage} />
            </div>
          </div>

          {/* Body */}
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="post-body">Body</Label>
            <Textarea
              id="post-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              className="nice-scrollbar max-h-[360px] font-mono text-xs"
            />
            <p className="text-xs text-muted-foreground">
              Start each section with &quot;## Heading&quot;; start bullet lines with &quot;- &quot;.
            </p>
            <UploadButton accept={ANY_MEDIA} label="Insert media" onDone={(url, name) => setBody((b) => `${b.trim()}\n\n![${name}](${url})`.trim())} />
          </div>
        </div>
      </form>

      {row ? (
        <div className="flex flex-wrap justify-between gap-2">
          <Button size="sm" variant="ghost" onClick={onMoreFields}>
            More fields (intro, lessons, cover)
          </Button>
          <Button size="sm" variant="ghost" className="text-destructive" onClick={remove}>
            Delete post
          </Button>
        </div>
      ) : null}
    </div>

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{title || 'Untitled'}</DialogTitle>
            <DialogDescription>{excerpt || 'No excerpt yet.'}</DialogDescription>
          </DialogHeader>
          {image ? <MediaEmbed src={image} alt="" /> : null}
          {data.overview ? <p className="text-sm leading-relaxed">{data.overview}</p> : null}
          {sections.map((section, i) => (
            <section key={i} className="space-y-2">
              <h3 className="font-display text-lg">{section.heading}</h3>
              {section.paragraphs.map((p, n) => {
                const embed = parseEmbed(p)
                return embed ? <MediaEmbed key={n} {...embed} /> : <p key={n} className="text-sm leading-relaxed text-muted-foreground">{p}</p>
              })}
              {section.bullets?.length ? (
                <ul className="list-disc pl-5 text-sm text-muted-foreground">
                  {section.bullets.map((b, n) => <li key={n}>{b}</li>)}
                </ul>
              ) : null}
            </section>
          ))}
        </DialogContent>
      </Dialog>
    </>
  )
}
