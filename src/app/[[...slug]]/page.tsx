import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SiteShell } from '@/components/site/SiteShell'
import { getSiteData } from '@/lib/server/site'
import { jsonLd, jsonLdString, metadataFor, resolveRoute } from '@/lib/server/seo'

// Read the database on every request so admin edits show up immediately.
export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug?: string[] }> }

const clean = (slug?: string[]) => (slug ?? []).map((s) => decodeURIComponent(s))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = getSiteData()
  const route = resolveRoute(clean((await params).slug), data)
  return route ? metadataFor(route, data) : { title: 'Page not found', robots: { index: false } }
}

export default async function Page({ params }: Props) {
  const data = getSiteData()
  const route = resolveRoute(clean((await params).slug), data)
  if (!route) notFound()
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd(route, data)) }} />
      <SiteShell data={data} />
    </>
  )
}
