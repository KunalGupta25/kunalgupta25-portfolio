import { SiteShell } from '@/components/site/SiteShell'
import { getSiteData } from '@/lib/server/site'

// Read the database on every request so admin edits show up immediately.
export const dynamic = 'force-dynamic'

export default function Home() {
  return <SiteShell data={getSiteData()} />
}
