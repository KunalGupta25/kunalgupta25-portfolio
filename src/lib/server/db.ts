import 'server-only'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { seed } from './seed'

const globalForDb = globalThis as unknown as { portfolioDb?: DatabaseSync }

function open(): DatabaseSync {
  const file = resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATABASE_PATH || 'data/portfolio.db')
  mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA busy_timeout = 5000;
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS content (
      kind TEXT NOT NULL, slug TEXT NOT NULL, data TEXT NOT NULL,
      published INTEGER NOT NULL DEFAULT 0, sort INTEGER NOT NULL DEFAULT 0,
      updated TEXT NOT NULL, PRIMARY KEY (kind, slug));
    CREATE TABLE IF NOT EXISTS leads (
      id INTEGER PRIMARY KEY, source TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '',
      company TEXT NOT NULL DEFAULT '', service TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '',
      value INTEGER, status TEXT NOT NULL DEFAULT 'New', created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, type TEXT NOT NULL,
      date TEXT NOT NULL, time TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Pending', created TEXT NOT NULL);
    CREATE UNIQUE INDEX IF NOT EXISTS bookings_slot ON bookings (date, time) WHERE status <> 'Cancelled';
    CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, client TEXT NOT NULL, service TEXT NOT NULL DEFAULT '',
      amount INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'Pending', issued TEXT NOT NULL, due TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, expires INTEGER NOT NULL, credential TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS views (slug TEXT PRIMARY KEY, count INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS automation_hooks (
      slug TEXT PRIMARY KEY, url TEXT NOT NULL DEFAULT '', runs INTEGER NOT NULL DEFAULT 0, last_run TEXT NOT NULL DEFAULT '');
  `)
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_auth (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS blocks (
      id INTEGER PRIMARY KEY, date TEXT NOT NULL DEFAULT '', weekday INTEGER NOT NULL DEFAULT -1,
      time TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS webhooks (
      id INTEGER PRIMARY KEY, name TEXT NOT NULL, event TEXT NOT NULL, url TEXT NOT NULL,
      secret TEXT NOT NULL DEFAULT '', enabled INTEGER NOT NULL DEFAULT 1,
      lastStatus TEXT NOT NULL DEFAULT '', lastRun TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS webhook_log (
      id INTEGER PRIMARY KEY, hook INTEGER NOT NULL, name TEXT NOT NULL, event TEXT NOT NULL,
      ok INTEGER NOT NULL, detail TEXT NOT NULL DEFAULT '', created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS webhook_outbox (
      id INTEGER PRIMARY KEY, hook INTEGER NOT NULL, event TEXT NOT NULL, payload TEXT NOT NULL, deliveryId TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0, nextAttempt INTEGER NOT NULL, failed INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS oauth_clients (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, redirect_uris TEXT NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS oauth_codes (
      hash TEXT PRIMARY KEY, client_id TEXT NOT NULL, redirect_uri TEXT NOT NULL, challenge TEXT NOT NULL,
      scope TEXT NOT NULL, expires INTEGER NOT NULL, credential TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS oauth_tokens (
      hash TEXT PRIMARY KEY, kind TEXT NOT NULL, client_id TEXT NOT NULL, scope TEXT NOT NULL,
      expires INTEGER NOT NULL, credential TEXT NOT NULL, created INTEGER NOT NULL);
  `)
  // Columns added after the first release. Existing databases are upgraded in place.
  const add: Record<string, string[]> = {
    leads: ['updated', 'phone', 'whatsapp', 'bestTime', 'timezone', 'notes'],
    bookings: ['phone', 'whatsapp', 'bestTime', 'timezone', 'adminNote', 'reminded INTEGER NOT NULL DEFAULT 0', 'followed INTEGER NOT NULL DEFAULT 0'],
    automation_hooks: ['secret'],
    invoices: ['created', 'email', 'address', "items TEXT NOT NULL DEFAULT '[]'", 'taxRate REAL NOT NULL DEFAULT 0', 'notes', 'token', 'reminders INTEGER NOT NULL DEFAULT 0', 'lastReminded'],
  }
  for (const [table, columns] of Object.entries(add)) {
    const have = (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name)
    for (const column of columns) {
      const [name, ...rest] = column.split(' ')
      if (!have.includes(name)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${rest.join(' ') || "TEXT NOT NULL DEFAULT ''"}`)
    }
  }
  db.exec("UPDATE invoices SET token = lower(hex(randomblob(16))) WHERE token = ''")
  seed(db)
  // The "AI & Automation" project category was renamed to "AI".
  db.exec("UPDATE content SET data = json_set(data, '$.category', 'AI') WHERE kind = 'project' AND json_extract(data, '$.category') = 'AI & Automation'")
  return db
}

export function db(): DatabaseSync {
  return (globalForDb.portfolioDb ??= open())
}
