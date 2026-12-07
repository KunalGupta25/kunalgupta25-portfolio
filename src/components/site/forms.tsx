'use client'

/** Posts JSON and returns an error message, or null on success. */
export async function postJson(url: string, body: unknown): Promise<string | null> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (response.ok) return null
    const data = await response.json().catch(() => null)
    return data?.error || 'Something went wrong. Please try again.'
  } catch {
    return 'Network problem. Please check your connection and try again.'
  }
}

/** Hidden field that people never see; bots that fill it in are ignored by the server. */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <input
      type="text"
      name="website"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      tabIndex={-1}
      autoComplete="off"
      aria-hidden="true"
      className="absolute -left-[9999px] h-px w-px opacity-0"
    />
  )
}
