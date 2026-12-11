import type { Metadata } from 'next'
import { Compass } from 'lucide-react'

export const metadata: Metadata = { title: 'Page not found', robots: { index: false, follow: true } }

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background px-6 text-center text-foreground">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </span>
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Page not found</h1>
      <p className="max-w-md text-muted-foreground">That address does not exist, or the page is no longer published.</p>
      <div className="flex flex-wrap justify-center gap-3 text-sm font-medium">
        <a href="/" className="rounded-lg bg-primary px-5 py-3 text-primary-foreground">Back to Home</a>
        <a href="/projects" className="rounded-lg border border-border px-5 py-3">See projects</a>
        <a href="/contact" className="rounded-lg border border-border px-5 py-3">Contact</a>
      </div>
    </main>
  )
}
