'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { postJson } from '@/components/site/forms'

export function LoginView({ configured }: { configured: boolean }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    let message = await postJson('/api/auth/login', { email, password })
    if (!message) {
      // Say why instead of silently showing the form again if the cookie was not kept.
      const session = await fetch('/api/auth/session', { cache: 'no-store' }).then((r) => r.json()).catch(() => null)
      if (!session?.authenticated) message = 'Your browser did not keep the sign-in cookie. Allow cookies and use HTTPS or localhost.'
    }
    if (message) {
      setError(message)
      setBusy(false)
    } else window.location.replace('/admin')
  }

  return (
    <div className="mx-auto w-full max-w-sm px-4 py-20">
      <div className="rounded-2xl border bg-card p-6 shadow-warm dark:shadow-dusk">
        <h1 className="font-display text-2xl">Admin sign in</h1>
        <p className="mt-1 text-sm text-muted-foreground">For the site owner only.</p>
        {!configured && (
          <p role="alert" className="mt-4 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
            No admin account yet. Run <code>npm run setup</code> on the server, then restart.
          </p>
        )}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-email">Email</Label>
            <Input id="login-email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="login-password">Password</Label>
            <Input id="login-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="cta-glow h-11 w-full">
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  )
}
