'use client'

import { Reveal } from '@/components/site/Reveal'
import { Breadcrumbs } from '@/components/site/Breadcrumbs'
import { useSite } from '@/components/site/SiteDataContext'
import { faqItems } from '@/content/faq'
import { ChevronDown } from 'lucide-react'

export function FaqView() {
  const { settings } = useSite()
  const items = faqItems(settings)
  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 md:py-20">
      <Breadcrumbs items={[{ label: 'FAQ' }]} />
      <Reveal>
        <h1 className="mt-6 font-display text-4xl font-bold tracking-tight sm:text-5xl">Frequently asked questions</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Short answers about working with {settings.legalName}. Anything missing? <a className="text-primary underline underline-offset-4" href="/contact">Ask me directly</a>.
        </p>
      </Reveal>
      <div className="mt-10 divide-y divide-border rounded-xl border border-border bg-card">
        {items.map((item) => (
          <details key={item.question} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-semibold [&::-webkit-details-marker]:hidden">
              <h2 className="text-lg font-semibold">{item.question}</h2>
              <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="mt-3 leading-relaxed text-muted-foreground">{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
