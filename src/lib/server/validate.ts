import 'server-only'
import { defaultSettings } from '@/content/profile'
import { projectCategories } from '@/content/projects'
import { EXPERIMENT_GRADIENTS } from '@/content/experiments'
import type { Settings } from '@/lib/site-types'
import { isEmail, str } from './http'

export const CONTENT_KINDS = ['project', 'post', 'automation', 'experiment']
const GRADIENTS = ['from-fir via-pine to-ink', 'from-brass via-bronze to-night', 'from-ink via-fir to-pine', 'from-bronze via-brass to-night']

type Shape = 'text' | 'long' | 'list' | { [key: string]: Shape }[]

const shapes: Record<string, Record<string, Shape>> = {
  project: {
    title: 'text', image: 'text', gallery: 'list', previewMode: 'text', previewUrl: 'text', subtitle: 'text', description: 'long', category: 'text', tags: 'list', stack: 'list',
    timeline: 'text', role: 'text', overview: 'long', challenge: 'long', challengePoints: 'list',
    solution: 'long', solutionPoints: 'list', flow: [{ label: 'text', detail: 'long' }],
    metrics: [{ value: 'text', label: 'text' }], liveUrl: 'text', codeUrl: 'text',
    glyph: 'text', coverGradient: 'text',
  },
  post: {
    title: 'text', image: 'text', excerpt: 'long', category: 'text', date: 'text', readTime: 'text', overview: 'long',
    whatYouLearn: 'list', tags: 'list', publishAt: 'text', flowTitle: 'text', flowSteps: 'list',
    body: [{ id: 'text', heading: 'text', paragraphs: 'list', bullets: 'list' }],
    lessons: 'list', glyph: 'text', gradient: 'text',
  },
  automation: {
    title: 'text', image: 'text', category: 'text', tagline: 'text', summary: 'long', tools: 'list',
    metrics: [{ value: 'text', label: 'text' }], workflow: [{ label: 'text', detail: 'long' }],
    inputs: 'list', outputs: 'list', benefits: 'list', glyph: 'text', gradient: 'text',
  },
  experiment: { title: 'text', image: 'text', tags: 'list', description: 'long', href: 'text', glyph: 'text', gradient: 'text' },
}

function clean(shape: Shape, value: unknown): unknown {
  if (shape === 'text') return str(value, 300)
  if (shape === 'long') return str(value, 8000)
  const items = Array.isArray(value) ? value.slice(0, 80) : []
  if (shape === 'list') return items.map((v) => str(v, 4000)).filter(Boolean)
  const row = shape[0]
  return items.map((v) =>
    Object.fromEntries(Object.entries(row).map(([k, s]) => [k, clean(s, (v as Record<string, unknown>)?.[k])])),
  )
}

/** Links must be https/http or an in-site path, so stored content cannot inject script URLs. */
export const safeUrl = (url: string) => !url || /^(https?:\/\/|#\/|\/(?!\/))/i.test(url)

export function normaliseContent(kind: string, input: unknown):
  | { item: Record<string, unknown> & { slug: string } }
  | { error: string } {
  if (!input || typeof input !== 'object') return { error: 'Invalid content' }
  const data = input as Record<string, unknown>
  const item: Record<string, unknown> = Object.fromEntries(
    Object.entries(shapes[kind]).map(([key, shape]) => [key, clean(shape, data[key])]),
  )
  if (!item.title) return { error: 'Title is required.' }
  if (![String(item.image), ...((item.gallery as string[] | undefined) ?? [])].every(safeUrl))
    return { error: 'Images must be uploads or links that start with https://' }
  const slug = (str(data.slug, 80) || String(item.title)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
  if (!slug) return { error: 'Add a web address (slug) using letters or numbers.' }
  const gradientKey = kind === 'project' ? 'coverGradient' : 'gradient'
  item[gradientKey] ||= GRADIENTS[slug.length % GRADIENTS.length]
  item.glyph ||= `<${slug.split('-')[0]}/>`
  if (kind === 'project') {
    if (!projectCategories.includes(item.category as never)) return { error: 'Choose a category.' }
    if (!safeUrl(String(item.liveUrl)) || !safeUrl(String(item.codeUrl))) return { error: 'Links must start with https://' }
    item.previewMode = item.previewMode === 'embed' ? 'embed' : 'media'
    if (item.previewUrl && !/^https:\/\//i.test(String(item.previewUrl))) return { error: 'The preview link must start with https://' }
    if (item.previewMode === 'embed' && !item.previewUrl) return { error: 'Add a preview link, or switch the preview back to the media gallery.' }
    item.featured = Boolean(data.featured)
    item.recruiter = Boolean(data.recruiter)
    item.screenshots = []
  }
  if (kind === 'experiment') {
    if (!safeUrl(String(item.href))) return { error: 'The link must start with https:// or /' }
    item.href = String(item.href).replace(/^#\//, '/')
    if (!EXPERIMENT_GRADIENTS.includes(String(item.gradient))) item.gradient = EXPERIMENT_GRADIENTS[slug.length % EXPERIMENT_GRADIENTS.length]
  }
  if (kind === 'post') {
    item.category ||= 'Development'
    const publishAt = String(item.publishAt)
    if (publishAt && !/^\d{4}-\d{2}-\d{2}$/.test(publishAt)) return { error: 'Choose a valid schedule date.' }
    if (publishAt) item.date = new Date(`${publishAt}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    item.date ||= new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    item.body = (item.body as { id: string; heading: string }[]).map((s, i) => ({ ...s, id: `s${i + 1}` }))
    const words = JSON.stringify(item.body).split(/\s+/).length
    item.readTime ||= `${Math.max(1, Math.round(words / 220))} min read`
    item.editorsPick = Boolean(data.editorsPick)
    item.featured = Boolean(data.featured)
  }
  return { item: { ...item, slug } }
}

export function normaliseSettings(input: Record<string, unknown>): { settings: Settings } | { error: string } {
  const settings = { ...defaultSettings }
  for (const key of ['siteTitle', 'themeDefault', 'email', 'role', 'location', 'availability', 'educationLine', 'heroSubtitle', 'linkedin', 'github', 'twitter', 'kofi', 'cvUrl', 'legalName'] as const)
    settings[key] = str(input[key], 400)
  settings.paymentDetails = str(input.paymentDetails, 1000)
  for (const key of ['positioning', 'aboutStory', 'recruiterSummary'] as const) settings[key] = str(input[key], 3000)
  for (const key of ['skills', 'certifications', 'languages'] as const) settings[key] = clean('list', input[key]) as string[]
  settings.education = clean([{ title: 'text', institution: 'text', period: 'text', detail: 'long' }], input.education) as Settings['education']
  settings.experience = clean([{ title: 'text', organisation: 'text', period: 'text', summary: 'long' }], input.experience) as Settings['experience']
  settings.siteTitle ||= defaultSettings.siteTitle
  settings.legalName ||= defaultSettings.legalName
  if (!['Light', 'Dark', 'System'].includes(settings.themeDefault)) settings.themeDefault = 'Light'
  if (!isEmail(settings.email)) return { error: 'Enter a valid contact email.' }
  for (const key of ['linkedin', 'github', 'twitter', 'kofi', 'cvUrl'] as const)
    if (!safeUrl(settings[key])) return { error: `The ${key} link must start with https:// or /` }
  return { settings }
}
