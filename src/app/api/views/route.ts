import { NextResponse } from 'next/server'
import { db } from '@/lib/server/db'
import { getSiteData } from '@/lib/server/site'
import { fail, rateLimited, readJson, sameOrigin, str } from '@/lib/server/http'

/** Counts article opens. Stores only a number per article, nothing about the visitor. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail('Cross-site request blocked', 403)
  if (rateLimited(request, 'view', 60, 3000)) return fail('Too many requests', 429)
  const slug = str((await readJson(request))?.slug, 80)
  if (!getSiteData().posts.some((p) => p.slug === slug)) return fail('Not found', 404)
  db().prepare('INSERT INTO views (slug, count) VALUES (?, 1) ON CONFLICT (slug) DO UPDATE SET count = count + 1').run(slug)
  return NextResponse.json({ ok: true })
}
