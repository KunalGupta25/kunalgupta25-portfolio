import 'server-only'
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { db } from './db'

export const SESSION_COOKIE = 'portfolio_session'
const TTL_SECONDS = 60 * 60 * 24 * 7

const sha = (value: string) => createHash('sha256').update(value).digest('hex')

export function authConfigured(): boolean {
  return Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD_HASH)
}

/** Changing the email or password invalidates every existing session. */
/** A password changed in the admin is stored in the database and wins over the one in .env. */
const passwordHash = (): string =>
  (db().prepare("SELECT value FROM admin_auth WHERE key = 'password_hash'").get() as { value: string } | undefined)?.value
  ?? String(process.env.ADMIN_PASSWORD_HASH)
export const credentialStamp = () => credential()
const credential = () => sha(`${process.env.ADMIN_EMAIL}\n${passwordHash()}`)

const matches = (password: string, stored: string) => {
  const [scheme, salt, expected] = stored.split('.')
  if (scheme !== 'scrypt' || !salt || !expected) return false
  const want = Buffer.from(expected, 'base64url')
  const got = scryptSync(password, Buffer.from(salt, 'base64url'), 64)
  return want.length === got.length && timingSafeEqual(want, got)
}

export function changePassword(current: string, next: string): string | null {
  if (!matches(current, passwordHash())) return 'Your current password is wrong.'
  if (next.length < 8) return 'Use at least 8 characters.'
  const salt = randomBytes(16)
  const hash = `scrypt.${salt.toString('base64url')}.${scryptSync(next, salt, 64).toString('base64url')}`
  db().prepare("INSERT INTO admin_auth (key, value) VALUES ('password_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(hash)
  db().prepare('DELETE FROM sessions').run() // every device has to sign in again
  return null
}

export function checkCredentials(email: string, password: string): boolean {
  if (!authConfigured()) return false
  const passwordOk = matches(password, passwordHash())
  const emailOk = email.trim().toLowerCase() === String(process.env.ADMIN_EMAIL).trim().toLowerCase()
  return passwordOk && emailOk
}

export async function createSession(secure: boolean) {
  const token = randomBytes(32).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  db().prepare('DELETE FROM sessions WHERE expires < ?').run(now)
  db().prepare('INSERT INTO sessions (token_hash, expires, credential) VALUES (?, ?, ?)').run(
    sha(token), now + TTL_SECONDS, credential(),
  )
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: 'strict', secure, path: '/', maxAge: TTL_SECONDS,
  })
}

export async function destroySession() {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) db().prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha(token))
  jar.delete(SESSION_COOKIE)
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  if (!token || !authConfigured()) return false
  return Boolean(
    db().prepare('SELECT 1 FROM sessions WHERE token_hash = ? AND expires > ? AND credential = ?').get(
      sha(token), Math.floor(Date.now() / 1000), credential(),
    ),
  )
}
