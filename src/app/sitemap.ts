import type { MetadataRoute } from 'next'
import { db } from '@/lib/server/db'
import { getSiteData } from '@/lib/server/site'
import { STATIC_PAGES, abs } from '@/lib/server/seo'
import { services } from '@/content/site'

export const dynamic = 'force-dynamic'

export default function sitemap(): MetadataRoute.Sitemap {
  const data = getSiteData()
  const updated = (kind: string, slug: string) => {
    const row = db().prepare('SELECT updated FROM content WHERE kind = ? AND slug = ?').get(kind, slug) as { updated: string } | undefined
    return row?.updated ? new Date(row.updated) : undefined
  }
  return [
    ...STATIC_PAGES.map((p) => ({ url: abs(p.path === '/' ? '/' : p.path), priority: p.priority })),
    ...services.map((s) => ({ url: abs(`/services/${s.slug}`), priority: 0.8 })),
    ...data.projects.map((p) => ({ url: abs(`/projects/${p.slug}`), lastModified: updated('project', p.slug), priority: 0.8 })),
    ...data.posts.map((p) => ({ url: abs(`/blog/${p.slug}`), lastModified: updated('post', p.slug), priority: 0.7 })),
    ...data.automations.map((a) => ({ url: abs(`/automation-lab/${a.slug}`), lastModified: updated('automation', a.slug), priority: 0.6 })),
  ]
}
