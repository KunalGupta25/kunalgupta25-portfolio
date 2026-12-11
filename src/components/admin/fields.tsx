'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { ANY_MEDIA, IMAGES, UploadButton } from './upload'

export interface Field {
  key: string
  label: string
  type?: 'text' | 'image' | 'pdf' | 'gallery' | 'long' | 'list' | 'rows' | 'sections' | 'check' | 'select'
  /** Column names for "rows": one item per line, columns separated by | */
  columns?: string[]
  options?: string[]
  /** Display names for select options, keyed by option value. */
  labels?: Record<string, string>
  /** Hide the field unless this returns true for the current form values. */
  showIf?: (form: Record<string, unknown>) => boolean
  /** Share a row with the next half-width field. */
  half?: boolean
  /** Helper line shown under the field. */
  hint?: string
}

type Item = Record<string, unknown>

/** Converts stored values into what the text boxes show. */
export function toForm(fields: Field[], item: Item): Item {
  return Object.fromEntries(
    fields.map((f) => {
      const v = item[f.key]
      const arr = Array.isArray(v) ? v : []
      if (f.type === 'check') return [f.key, Boolean(v)]
      if (f.type === 'list' || f.type === 'gallery') return [f.key, arr.join('\n')]
      if (f.type === 'rows') return [f.key, arr.map((r) => f.columns!.map((c) => (r as Item)[c] ?? '').join(' | ')).join('\n')]
      if (f.type === 'sections')
        return [f.key, (arr as { heading: string; paragraphs: string[]; bullets?: string[] }[])
          .map((s) => [`## ${s.heading}`, ...s.paragraphs, (s.bullets ?? []).map((b) => `- ${b}`).join('\n')].filter(Boolean).join('\n\n'))
          .join('\n\n')]
      return [f.key, typeof v === 'string' ? v : (f.options?.[0] ?? '')]
    }),
  )
}

const lines = (text: unknown) => String(text ?? '').split('\n').map((l) => l.trim()).filter(Boolean)

export function fromForm(fields: Field[], form: Item): Item {
  return Object.fromEntries(
    fields.map((f) => {
      const v = form[f.key]
      if (f.type === 'list' || f.type === 'gallery') return [f.key, lines(v)]
      if (f.type === 'rows')
        return [f.key, lines(v).map((line) => {
          const parts = line.split('|').map((p) => p.trim())
          const last = f.columns!.length - 1
          return Object.fromEntries(f.columns!.map((c, i) => [c, i === last ? parts.slice(i).join(' | ') : (parts[i] ?? '')]))
        })]
      if (f.type === 'sections') {
        const sections: { heading: string; paragraphs: string[]; bullets: string[] }[] = []
        for (const line of lines(v)) {
          if (line.startsWith('## ') || !sections.length)
            sections.push({ heading: line.startsWith('## ') ? line.slice(3) : 'Introduction', paragraphs: [], bullets: [] })
          if (line.startsWith('## ')) continue
          const current = sections[sections.length - 1]
          if (line.startsWith('- ')) current.bullets.push(line.slice(2))
          else current.paragraphs.push(line)
        }
        return [f.key, sections]
      }
      return [f.key, v]
    }),
  )
}

export function FieldList({ fields, form, onChange }: { fields: Field[]; form: Item; onChange: (next: Item) => void }) {
  return (
    <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
      {fields.filter((f) => !f.showIf || f.showIf(form)).map((f) => {
        const id = `field-${f.key}`
        const set = (value: unknown) => onChange({ ...form, [f.key]: value })
        const span = f.half || f.type === 'check' ? '' : 'sm:col-span-2'
        if (f.type === 'check')
          return (
            <label key={f.key} htmlFor={id} className={`flex cursor-pointer items-start justify-between gap-3 rounded-lg border bg-muted/30 p-3 text-sm`}>
              <span>
                <span className="block font-medium">{f.label}</span>
                {f.hint ? <span className="mt-0.5 block text-xs text-muted-foreground">{f.hint}</span> : null}
              </span>
              <Switch id={id} checked={Boolean(form[f.key])} onCheckedChange={(v) => set(v)} className="mt-0.5" />
            </label>
          )
        const hint =
          f.type === 'list' ? 'One per line' :
          f.type === 'gallery' ? 'One link per line. Uploads are added to the end.' :
          f.type === 'rows' ? `One per line: ${f.columns!.join(' | ')}` :
          f.type === 'sections' ? 'Start each section with "## Heading"; start bullet lines with "- "' : ''
        const help = f.hint ?? hint
        const value = String(form[f.key] ?? '')
        return (
          <div key={f.key} className={`space-y-1.5 ${span}`}>
            <Label htmlFor={id}>{f.label}</Label>
            {f.type === 'select' ? (
              <select id={id} className="h-10 w-full rounded-md border bg-background px-2 text-sm" value={value} onChange={(e) => set(e.target.value)}>
                {f.options!.map((o) => <option key={o} value={o}>{f.labels?.[o] ?? o}</option>)}
              </select>
            ) : !f.type || f.type === 'text' ? (
              <Input id={id} value={value} onChange={(e) => set(e.target.value)} />
            ) : f.type === 'image' || f.type === 'pdf' ? (
              <div className="flex items-center gap-2">
                {f.type === 'image' && value ? (
                  <img src={value} alt="" className="h-9 w-9 rounded border object-cover" />
                ) : null}
                <Input id={id} value={value} onChange={(e) => set(e.target.value)} />
                <UploadButton accept={f.type === 'pdf' ? 'application/pdf' : IMAGES} onDone={(url) => set(url)} />
              </div>
            ) : (
              <Textarea id={id} rows={f.type === 'sections' ? 16 : 4} value={value} onChange={(e) => set(e.target.value)} />
            )}
            {f.type === 'gallery' && (
              <UploadButton accept={`${IMAGES},video/mp4,video/webm`} onDone={(url) => set([value.trim(), url].filter(Boolean).join('\n'))} />
            )}
            {f.type === 'sections' && (
              <UploadButton accept={ANY_MEDIA} label="Insert media" onDone={(url, name) => set(`${value.trim()}\n\n![${name}](${url})`.trim())} />
            )}
            {help && <p className="text-xs text-muted-foreground">{help}</p>}
          </div>
        )
      })}
    </div>
  )
}
