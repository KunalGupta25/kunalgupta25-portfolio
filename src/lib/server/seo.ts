import 'server-only'
import type { Metadata } from 'next'
import { db } from './db'
import { faqItems } from '@/content/faq'
import { services } from '@/content/site'
import type { SiteData } from '@/lib/site-types'

export const siteUrl = () => (process.env.SITE_URL || process.env.MCP_PUBLIC_URL || 'https://kunalgupta25.me').replace(/\/+$/, '')
export const abs = (path: string) => (/^https?:\/\//.test(path) ? path : `${siteUrl()}${path.startsWith('/') ? path : `/${path}`}`)

interface StaticPage { path: string; title: string; description: string; priority: number }

export const STATIC_PAGES: StaticPage[] = [
  { path: '/', title: 'Kunal Gupta — AI & Full-Stack Developer', priority: 1, description: 'I build websites, AI applications and automations for businesses and teams — turning ideas into working software that saves real hours every week.' },
  { path: '/projects', title: 'Projects', priority: 0.9, description: 'Selected websites, AI products and automations built by Kunal Gupta, with the problem, the solution and the stack behind each one.' },
  { path: '/services', title: 'Services', priority: 0.9, description: 'Business website development, AI automation and white-label development. What each service includes and how a project runs.' },
  { path: '/ai-lab', title: 'AI Lab', priority: 0.7, description: 'Hands-on AI experiments: agents, retrieval, MCP tools and working demos, documented from hypothesis to result.' },
  { path: '/automation-lab', title: 'Automation Lab', priority: 0.7, description: 'Case studies of real workflow automations, with the steps, tools and measured results.' },
  { path: '/blog', title: 'Blog', priority: 0.8, description: 'Practical writing on AI automation, web development and shipping software as a freelancer.' },
  { path: '/about', title: 'About', priority: 0.7, description: 'Who Kunal Gupta is, how he works, his skills, education and certifications.' },
  { path: '/recruiters', title: 'For Recruiters', priority: 0.6, description: 'A one-page summary for recruiters: role, skills, education, certifications, availability and CV.' },
  { path: '/faq', title: 'Frequently Asked Questions', priority: 0.6, description: 'Straight answers about services, pricing, booking a consultation, availability and data handling.' },
  { path: '/contact', title: 'Contact', priority: 0.6, description: 'Email, LinkedIn and the contact form for Kunal Gupta. Replies within one working day.' },
  { path: '/start-project', title: 'Start a Project', priority: 0.6, description: 'Share a project brief and get a written estimate.' },
  { path: '/book-consultation', title: 'Book a Consultation', priority: 0.6, description: 'Book a free consultation call. Pick a date and a time slot (IST).' },
  { path: '/privacy', title: 'Privacy Policy', priority: 0.2, description: 'What personal data this site collects, why, how long it is kept, and your rights.' },
  { path: '/terms', title: 'Terms of Service', priority: 0.2, description: 'The terms for using this website and booking services.' },
  { path: '/cookies', title: 'Cookie Policy', priority: 0.2, description: 'The few cookies and browser storage items this site uses, and what they do.' },
  { path: '/refunds', title: 'Refund & Cancellation Policy', priority: 0.2, description: 'How consultations, payments, cancellations and refunds work.' },
  { path: '/disclaimer', title: 'Disclaimer', priority: 0.2, description: 'Limits of the information, experiments and case studies published on this site.' },
]

export interface Crumb { name: string; path: string }
export interface Resolved {
  path: string
  title: string
  description: string
  image?: string
  kind: 'page' | 'project' | 'service' | 'automation' | 'post'
  item?: unknown
  crumbs: Crumb[]
}

const SECTION: Record<string, string> = { projects: 'Projects', services: 'Services', 'automation-lab': 'Automation Lab', blog: 'Blog' }

/** Maps a URL to what it shows, or null when nothing lives there (a real 404). */
export function resolveRoute(segments: string[], data: SiteData): Resolved | null {
  if (segments.length === 0) return { ...STATIC_PAGES[0], kind: 'page', crumbs: [] }
  const [root, slug] = segments
  if (segments.length > 2) return null
  if (!slug) {
    const page = STATIC_PAGES.find((p) => p.path === `/${root}`)
    return page ? { ...page, kind: 'page', crumbs: [{ name: page.title, path: page.path }] } : null
  }
  const list = SECTION[root]
  if (!list) return null
  const section: Crumb = { name: list, path: `/${root}` }
  const done = (r: Omit<Resolved, 'path' | 'crumbs'>, name: string): Resolved =>
    ({ ...r, path: `/${root}/${slug}`, crumbs: [section, { name, path: `/${root}/${slug}` }] })
  if (root === 'projects') {
    const p = data.projects.find((x) => x.slug === slug)
    return p ? done({ kind: 'project', item: p, title: p.title, description: p.description || p.subtitle, image: p.image }, p.title) : null
  }
  if (root === 'services') {
    const s = services.find((x) => x.slug === slug)
    return s ? done({ kind: 'service', item: s, title: s.title, description: s.description }, s.title) : null
  }
  if (root === 'automation-lab') {
    const a = data.automations.find((x) => x.slug === slug)
    return a ? done({ kind: 'automation', item: a, title: a.title, description: a.summary || a.tagline, image: a.image }, a.title) : null
  }
  const post = data.posts.find((x) => x.slug === slug)
  return post ? done({ kind: 'post', item: post, title: post.title, description: post.excerpt, image: post.image }, post.title) : null
}

export function metadataFor(r: Resolved, data: SiteData): Metadata {
  const { siteTitle, twitter } = data.settings
  const url = abs(r.path)
  const full = r.path === '/' ? r.title : `${r.title} | ${siteTitle}`
  const description = r.description.replace(/\s+/g, ' ').trim().slice(0, 300)
  const image = abs(r.image || '/og')
  const handle = /(?:x|twitter)\.com\/([A-Za-z0-9_]+)/.exec(twitter || '')?.[1]
  const post = r.kind === 'post' ? (r.item as { date: string }) : null
  const published = post ? isoDate(post.date) : undefined
  return {
    title: { absolute: full },
    description,
    alternates: { canonical: url },
    openGraph: {
      type: post ? 'article' : 'website', url, title: full, description, siteName: siteTitle, locale: 'en_IN',
      images: [{ url: image, width: 1200, height: 630, alt: r.title }],
      ...(published ? { publishedTime: published, authors: [data.settings.legalName] } : {}),
    },
    twitter: { card: 'summary_large_image', title: full, description, images: [image], ...(handle ? { creator: `@${handle}` } : {}) },
  }
}

export function isoDate(text: string | undefined): string | undefined {
  if (!text) return undefined
  const t = Date.parse(`${text} 12:00 UTC`)
  return Number.isNaN(t) ? undefined : new Date(t).toISOString().slice(0, 10)
}

export function contentUpdated(kind: string, slug: string): string | undefined {
  const row = db().prepare('SELECT updated FROM content WHERE kind = ? AND slug = ?').get(kind, slug) as { updated: string } | undefined
  return row?.updated
}

/** Structured data for a page: who runs the site, what the page is, where it sits. */
export function jsonLd(r: Resolved, data: SiteData): object {
  const s = data.settings
  const base = siteUrl()
  const personId = `${base}/#person`
  const siteId = `${base}/#website`
  const url = abs(r.path)
  const person = {
    '@type': 'Person', '@id': personId, name: s.legalName, url: base, jobTitle: s.role, email: s.email,
    image: abs('/portrait-photo.webp'), description: s.positioning,
    address: { '@type': 'PostalAddress', addressLocality: s.location.split(',')[0].trim(), addressCountry: 'IN' },
    sameAs: [s.linkedin, s.github, s.twitter, s.kofi].filter(Boolean),
    knowsAbout: s.skills.slice(0, 20),
  }
  const website = { '@type': 'WebSite', '@id': siteId, url: base, name: s.siteTitle, inLanguage: 'en', publisher: { '@id': personId } }
  const pageType: Record<string, string> = { '/about': 'AboutPage', '/contact': 'ContactPage', '/faq': 'FAQPage', '/projects': 'CollectionPage', '/blog': 'CollectionPage', '/automation-lab': 'CollectionPage' }
  const page: Record<string, unknown> = {
    '@type': pageType[r.path] || 'WebPage', '@id': `${url}#webpage`, url, name: r.title, description: r.description,
    isPartOf: { '@id': siteId }, about: { '@id': personId }, inLanguage: 'en',
    ...(r.image ? { primaryImageOfPage: { '@type': 'ImageObject', url: abs(r.image) } } : {}),
  }
  const graph: unknown[] = [person, website, page]

  if (r.crumbs.length > 1 || (r.crumbs.length === 1 && r.path !== '/')) {
    const trail = [{ name: 'Home', path: '/' }, ...r.crumbs]
    graph.push({
      '@type': 'BreadcrumbList', itemListElement: trail.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.path) })),
    })
  }
  if (r.path === '/faq') {
    page.mainEntity = faqItems(s).map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.answer } }))
  }
  if (r.path === '/services') {
    graph.push({
      '@type': 'ProfessionalService', '@id': `${base}/#service`, name: s.siteTitle, url: base, founder: { '@id': personId }, areaServed: 'Worldwide', email: s.email,
      address: person.address, hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: services.map((x) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: x.title, description: x.description, url: abs(`/services/${x.slug}`) } })) },
    })
  }
  if (r.kind === 'service') {
    const x = r.item as { title: string; description: string }
    graph.push({ '@type': 'Service', name: x.title, description: x.description, url, provider: { '@id': personId }, areaServed: 'Worldwide', serviceType: x.title })
  }
  if (r.kind === 'project') {
    const x = r.item as { title: string; description: string; stack: string[]; tags: string[]; liveUrl?: string; codeUrl?: string; image?: string }
    graph.push({
      '@type': 'CreativeWork', name: x.title, description: x.description, url, author: { '@id': personId }, keywords: [...(x.tags ?? []), ...(x.stack ?? [])].join(', '),
      ...(x.image ? { image: abs(x.image) } : {}), ...(x.liveUrl ? { sameAs: x.liveUrl } : {}), ...(x.codeUrl ? { codeRepository: x.codeUrl } : {}),
      dateModified: contentUpdated('project', (r.item as { slug: string }).slug),
    })
  }
  if (r.kind === 'automation') {
    const x = r.item as { title: string; summary: string; tools: string[]; image?: string; slug: string }
    graph.push({ '@type': 'CreativeWork', name: x.title, description: x.summary, url, author: { '@id': personId }, keywords: x.tools.join(', '), ...(x.image ? { image: abs(x.image) } : {}), dateModified: contentUpdated('automation', x.slug) })
  }
  if (r.kind === 'post') {
    const x = r.item as { title: string; excerpt: string; date: string; category: string; tags?: string[]; image?: string; slug: string }
    graph.push({
      '@type': 'BlogPosting', headline: x.title, description: x.excerpt, url, mainEntityOfPage: { '@id': `${url}#webpage` },
      datePublished: isoDate(x.date), dateModified: (contentUpdated('post', x.slug) || '').slice(0, 10) || isoDate(x.date),
      author: { '@id': personId }, publisher: { '@id': personId }, articleSection: x.category, keywords: (x.tags ?? []).join(', '),
      image: abs(x.image || '/og'), inLanguage: 'en',
    })
  }
  return JSON.parse(JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }))
}

export const jsonLdString = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c')
