'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { Navbar } from '@/components/site/Navbar'
import { Footer } from '@/components/site/Footer'
import { SiteDataProvider } from '@/components/site/SiteDataContext'
import { RouteSwitch } from '@/components/views'
import { AdminView } from '@/components/admin/AdminView'
import { LoginView } from '@/components/admin/LoginView'
import type { SiteData } from '@/lib/site-types'

interface Props {
  data: SiteData
  /** Set only on /admin. */
  admin?: { authed: boolean; configured: boolean }
}

/** Paths that belong to the app server, not the page router: these must load normally. */
const SERVER_PATHS = /^\/(api|mcp|oauth|invoice|media|\.well-known|llms|sitemap|robots|og)(\/|\.|$)/

export function SiteShell({ data, admin }: Props) {
  const pathname = usePathname() || '/'
  const router = useRouter()
  const segments = pathname.split('/').filter(Boolean).map(decodeURIComponent)
  const path = segments.length ? `/${segments.join('/')}` : ''

  // Old "#/projects/x" links (shared before the site had real URLs) move to "/projects/x".
  useEffect(() => {
    const hash = window.location.hash
    if (!hash.startsWith('#/')) return
    const target = hash.slice(1).replace(/^\/home\/?$/, '/')
    router.replace(target)
  }, [router])

  // Internal links navigate without a full reload. Everything else behaves like a normal link.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const link = (event.target as Element | null)?.closest?.('a')
      if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
      let href = link.getAttribute('href') || ''
      if (href.startsWith('#/')) href = href.slice(1).replace(/^\/home\/?$/, '/')
      if (!href.startsWith('/') || href.startsWith('//') || SERVER_PATHS.test(href)) return
      event.preventDefault()
      if (href === `${window.location.pathname}${window.location.search}`) window.scrollTo({ top: 0, behavior: 'smooth' })
      else router.push(href)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [router])

  if (admin?.authed)
    return (
      <SiteDataProvider value={data}>
        <div className="bg-background text-foreground" id="main-content"><AdminView /></div>
      </SiteDataProvider>
    )

  return (
    <SiteDataProvider value={data}>
      <div className="flex min-h-screen flex-col bg-background text-foreground transition-colors duration-300">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-md focus:bg-background focus:px-3 focus:py-2 focus:shadow">
          Skip to content
        </a>
        <Navbar />
        <main className="flex-1" id="main-content">
          {admin ? (
            admin.authed ? <AdminView /> : <LoginView configured={admin.configured} />
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={path || 'home'}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
              >
                <RouteSwitch segments={segments} />
              </motion.div>
            </AnimatePresence>
          )}
        </main>
        <Footer />
      </div>
    </SiteDataProvider>
  )
}
