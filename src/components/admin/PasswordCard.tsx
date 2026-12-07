'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/** Change the admin password without touching .env. */
export function PasswordCard() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (next.length < 8) return toast.error('Use at least 8 characters.')
    if (next !== again) return toast.error('The new passwords do not match.')
    setBusy(true)
    const response = await fetch('/api/auth/password', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ current, next }),
    }).catch(() => null)
    setBusy(false)
    if (response?.ok) {
      toast.success('Password changed. Other devices are signed out.')
      setCurrent(''); setNext(''); setAgain('')
    } else toast.error((await response?.json().catch(() => null))?.error ?? 'Could not change the password.')
  }

  return (
    <form onSubmit={submit} className="rounded-xl border bg-card p-5 md:p-6">
      <h4 className="font-display text-xl">Admin password</h4>
      <p className="mt-1 text-sm text-muted-foreground">At least 8 characters. Changing it signs out every other device.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5"><Label htmlFor="pw-current">Current password</Label><Input id="pw-current" type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="pw-new">New password</Label><Input id="pw-new" type="password" autoComplete="new-password" required value={next} onChange={(e) => setNext(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="pw-again">Repeat new password</Label><Input id="pw-again" type="password" autoComplete="new-password" required value={again} onChange={(e) => setAgain(e.target.value)} /></div>
      </div>
      <Button type="submit" variant="secondary" className="mt-4" disabled={busy}>{busy ? 'Saving…' : 'Change password'}</Button>
    </form>
  )
}
