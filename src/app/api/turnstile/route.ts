import { NextResponse } from 'next/server'
import { turnstileSiteKey } from '@/lib/server/turnstile'

export const dynamic = 'force-dynamic'

/** Read at run time, so changing the key does not need a rebuild. */
export function GET() {
  return NextResponse.json({ siteKey: turnstileSiteKey() })
}
