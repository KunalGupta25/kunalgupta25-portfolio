import 'server-only'

export const turnstileSiteKey = () => (process.env.TURNSTILE_SECRET_KEY ? process.env.TURNSTILE_SITE_KEY || '' : '')

/** True when Turnstile is not configured, or the token passes Cloudflare's check. */
export async function passesTurnstile(token: unknown): Promise<boolean> {
  if (!turnstileSiteKey()) return true
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token }),
      signal: AbortSignal.timeout(8000),
    })
    return (await response.json()).success === true
  } catch {
    return false
  }
}
