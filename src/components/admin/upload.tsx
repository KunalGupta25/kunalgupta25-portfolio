'use client'

import { useRef, useState } from 'react'
import { Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

export const IMAGES = 'image/png,image/jpeg,image/gif,image/webp,image/avif'
export const ANY_MEDIA = `${IMAGES},video/mp4,video/webm,audio/mpeg,application/pdf`

async function upload(file: File): Promise<{ url: string; name: string }> {
  const form = new FormData()
  form.set('file', file)
  const response = await fetch('/api/admin/media', { method: 'POST', body: form })
  const data = await response.json().catch(() => null)
  if (response.status === 401) window.location.assign('/admin')
  if (!response.ok) throw new Error(data?.error || 'Upload failed')
  return { url: data.url, name: file.name.replace(/\.[^.]+$/, '').replace(/[[\]()]/g, '') }
}

/** A button that stores the chosen file in the media database and reports its link. */
export function UploadButton({ accept, label = 'Upload', onDone }: {
  accept: string
  label?: string
  onDone: (url: string, name: string) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    try {
      const { url, name } = await upload(file)
      onDone(url, name)
      toast.success('File uploaded')
    } catch (error) {
      toast.error((error as Error).message)
    }
    setBusy(false)
  }

  return (
    <>
      <input ref={input} type="file" accept={accept} onChange={pick} className="hidden" />
      <Button type="button" size="sm" variant="secondary" className="h-9 shrink-0" disabled={busy} onClick={() => input.current?.click()}>
        <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
        {busy ? 'Uploading…' : label}
      </Button>
    </>
  )
}
