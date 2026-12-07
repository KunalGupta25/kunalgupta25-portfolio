'use client'

import { FileText, Film, Music } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { shortDate, useAdminData } from './api'
import { ANY_MEDIA, UploadButton } from './upload'

interface MediaFile { id: string; url: string; name: string; mime: string; size: number; created: string }

const size = (bytes: number) => (bytes < 1_048_576 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1_048_576).toFixed(1)} MB`)

export function AdminMedia() {
  const { data: files, loading, mutate, reload } = useAdminData<MediaFile[]>('/api/admin/media', [])

  const copy = (url: string) =>
    navigator.clipboard?.writeText(url).then(() => toast.success('Link copied'), () => toast.error(url)) ?? toast(url)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Images up to 8 MB, PDF 10 MB, MP3 20 MB, video 50 MB. Anyone with a file&apos;s link can open it.
        </p>
        <UploadButton accept={ANY_MEDIA} label="Upload file" onDone={() => reload()} />
      </div>
      {!loading && files.length === 0 ? (
        <p className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">No files yet.</p>
      ) : null}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {files.map((file) => {
          const Icon = file.mime.startsWith('video') ? Film : file.mime.startsWith('audio') ? Music : FileText
          return (
            <li key={file.id} className="overflow-hidden rounded-xl border bg-card">
              <a href={file.url} target="_blank" rel="noreferrer" className="flex h-32 items-center justify-center bg-muted">
                {file.mime.startsWith('image') ? (
                  <img src={file.url} alt={file.name} loading="lazy" className="h-full w-full object-cover" />
                ) : (
                  <Icon className="h-8 w-8 text-muted-foreground" aria-label={file.name} />
                )}
              </a>
              <div className="space-y-2 p-3">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">{size(file.size)} · {shortDate(file.created)}</p>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => copy(file.url)}>Copy link</Button>
                  <Button size="sm" variant="ghost" className="text-destructive"
                    onClick={() => confirm(`Delete ${file.name}?`) && mutate(`/api/admin/media?id=${file.id}`, 'DELETE', undefined, 'File deleted')}>
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
