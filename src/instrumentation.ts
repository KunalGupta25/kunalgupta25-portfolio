/** Retries queued webhook deliveries while the server runs, including ones left over from before a restart. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { drainOutbox } = await import('./lib/server/hooks')
  const timer = setInterval(() => void drainOutbox().catch((error) => console.error('Webhook retry failed:', error)), 30_000)
  timer.unref()
}
