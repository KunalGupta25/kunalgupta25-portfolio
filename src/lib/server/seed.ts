import 'server-only'
import type { DatabaseSync } from 'node:sqlite'
import { allProjects } from '@/content/projects'
import { blogPosts } from '@/content/blog'
import { automationCaseStudies } from '@/content/automations'
import { defaultSettings } from '@/content/profile'
import { defaultExperiments } from '@/content/experiments'

/** Runs once on an empty database. Later edits and deletions made in the admin are kept. */
export function seed(db: DatabaseSync) {
  db.exec('BEGIN IMMEDIATE')
  try {
    if (!db.prepare("SELECT 1 FROM meta WHERE key = 'seeded'").get()) {
      const now = new Date().toISOString()
      const insert = db.prepare(
        'INSERT INTO content (kind, slug, data, published, sort, updated) VALUES (?, ?, ?, ?, ?, ?)',
      )
      const add = (kind: string, items: { slug: string }[], published: number) =>
        items.forEach((item, i) => insert.run(kind, item.slug, JSON.stringify(item), published, i, now))
      add('project', allProjects, 1)
      add('automation', automationCaseStudies, 1)
      // Starter articles stay as drafts until the owner has reviewed them.
      add('post', blogPosts, 0)
      db.prepare("INSERT INTO meta (key, value) VALUES ('settings', ?)").run(JSON.stringify(defaultSettings))
      db.prepare("INSERT INTO meta (key, value) VALUES ('seeded', ?)").run(now)
    }
    // AI Lab experiments arrived after the first release, so they have their own one-time flag.
    if (!db.prepare("SELECT 1 FROM meta WHERE key = 'seeded_experiments'").get()) {
      const stamp = (db.prepare("SELECT value FROM meta WHERE key = 'seeded'").get() as { value: string }).value
      const insert = db.prepare('INSERT OR IGNORE INTO content (kind, slug, data, published, sort, updated) VALUES (?, ?, ?, 1, ?, ?)')
      defaultExperiments.forEach((item, i) => insert.run('experiment', item.slug, JSON.stringify(item), i, stamp))
      db.prepare("INSERT INTO meta (key, value) VALUES ('seeded_experiments', ?)").run(new Date().toISOString())
    }
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
