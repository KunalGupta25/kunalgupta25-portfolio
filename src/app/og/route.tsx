import { ImageResponse } from 'next/og'
import { getSettings } from '@/lib/server/site'

export const dynamic = 'force-dynamic'

/** Default share image (1200x630) used when a page has no cover of its own. */
export async function GET() {
  const s = getSettings()
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: 'linear-gradient(135deg,#10231d 0%,#1f6f5b 100%)', color: '#fff' }}>
        <div style={{ display: 'flex', fontSize: 34, letterSpacing: 2, opacity: 0.85 }}>{s.siteTitle}</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>{s.legalName}</div>
          <div style={{ display: 'flex', fontSize: 44, marginTop: 20, color: '#e8d9a8' }}>{s.role}</div>
          <div style={{ display: 'flex', fontSize: 30, marginTop: 28, opacity: 0.85 }}>Websites · AI applications · Automations</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'cache-control': 'public, max-age=3600' } },
  )
}
