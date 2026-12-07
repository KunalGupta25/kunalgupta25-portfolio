'use client'

import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Navbar } from '@/components/site/Navbar'
import { Footer } from '@/components/site/Footer'
import { SiteDataProvider } from '@/components/site/SiteDataContext'
import { RouteSwitch } from '@/components/views'
import { AdminView } from '@/components/admin/AdminView'
import { LoginView } from '@/components/admin/LoginView'
import { useHashRoute } from '@/hooks/useHashRoute'
import type { SiteData } from '@/lib/site-types'

interface Props {
  data: SiteData
  /** Set only on /admin. */
  admin?: { authed: boolean; configured: boolean }
}

export function SiteShell({ data, admin }: Props) {
  const { path, segments } = useHashRoute()
  const adminHash = segments[0] === 'admin' || segments[0] === 'login'

  // The admin lives at /admin only. Move old #/admin and #/login links there, and move
  // normal page links clicked from /admin back to the public site.
  useEffect(() => {
    if (!admin && adminHash) window.location.replace('/admin')
    else if (admin && path && !adminHash && window.location.hash.startsWith('#/')) {
      window.location.assign(`/${window.location.hash}`)
    }
  }, [admin, adminHash, path])

  // Scroll to top whenever the hash route changes
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [path])

  return (
    <SiteDataProvider value={data}>
      <div className="flex min-h-screen flex-col bg-background text-foreground transition-colors duration-300">
        <Navbar />
        <main className="flex-1" id="main-content">
          {admin ? (
            admin.authed ? <AdminView /> : <LoginView configured={admin.configured} />
          ) : adminHash ? null : (
            <AnimatePresence mode="wait">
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
