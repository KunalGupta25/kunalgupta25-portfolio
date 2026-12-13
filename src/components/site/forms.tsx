'use client'

import { useEffect, useRef } from 'react'

type TurnstileApi = { render: (el: HTMLElement, options: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void }
let token = ''
let widget = ''
const api = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile

/** Posts JSON and returns an error message, or null on success. */
export async function postJson(url: string, body: unknown): Promise<string | null> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...(body as object), turnstileToken: token }),
    })
    // A token works once, so ask for a fresh one for the next attempt.
    token = ''
    if (widget) api()?.reset(widget)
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

/** Cloudflare Turnstile. Renders nothing unless the server has both keys; only shows itself if a check is needed. */
export function Turnstile() {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let gone = false
    const render = (sitekey: string) => {
      if (gone || !box.current || !api()) return
      widget = api()!.render(box.current, {
        sitekey, appearance: 'interaction-only',
        callback: (value: string) => { token = value },
        'expired-callback': () => { token = '' },
      })
    }
    fetch('/api/turnstile').then((r) => r.json()).then(({ siteKey }) => {
      if (gone || !siteKey) return
      if (api()) return render(siteKey)
      let script = document.getElementById('turnstile-script') as HTMLScriptElement | null
      if (!script) {
        script = Object.assign(document.createElement('script'), { id: 'turnstile-script', src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true })
        document.head.appendChild(script)
      }
      script.addEventListener('load', () => render(siteKey), { once: true })
    }).catch(() => {})
    return () => {
      gone = true
      if (widget) api()?.remove(widget)
      widget = ''
      token = ''
    }
  }, [])
  return <div ref={box} />
}
