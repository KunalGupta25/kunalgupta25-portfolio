import type { Metadata } from 'next'
import { SiteShell } from '@/components/site/SiteShell'
import { authConfigured, isAdmin } from '@/lib/server/auth'
import { getSiteData } from '@/lib/server/site'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } }

// The server decides what to show, so there is exactly one sign-in screen and no redirect loop.
export default async function AdminPage() {
  return <SiteShell data={getSiteData()} admin={{ authed: await isAdmin(), configured: authConfigured() }} />
}
