import 'server-only'
import { db } from './db'
import { defaultSettings } from '@/content/profile'
import { todayIST, type Post, type Settings, type SiteData } from '@/lib/site-types'

export function getSettings(): Settings {
  const row = db().prepare("SELECT value FROM meta WHERE key = 'settings'").get() as { value: string } | undefined
  return { ...defaultSettings, ...(row ? JSON.parse(row.value) : {}) }
}

function published<T>(kind: string): T[] {
  const rows = db()
    .prepare('SELECT data FROM content WHERE kind = ? AND published = 1 ORDER BY sort, slug')
    .all(kind) as { data: string }[]
  return rows.map((r) => JSON.parse(r.data) as T)
}

export function getSiteData(): SiteData {
  return {
    settings: getSettings(),
    projects: published('project'),
    // Scheduled posts stay hidden until their date (India time).
    posts: published<Post>('post').filter((p) => !p.publishAt || p.publishAt <= todayIST()),
    automations: published('automation'),
    experiments: published('experiment'),
  }
}
