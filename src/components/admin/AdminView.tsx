'use client'

import { useState } from 'react'
import {
  BookOpen,
  Bot,
  FlaskConical,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  Settings,
  Users,
  Webhook,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { postJson } from '@/components/site/forms'
import { useSite } from '@/components/site/SiteDataContext'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { AdminOverview } from '@/components/admin/AdminOverview'
import { AdminLeads } from '@/components/admin/AdminLeads'
import { AdminProjects } from '@/components/admin/AdminProjects'
import { AdminBlog } from '@/components/admin/AdminBlog'
import { AdminAILab } from '@/components/admin/AdminAILab'
import { AdminAutomations } from '@/components/admin/AdminAutomations'
import { AdminMedia } from '@/components/admin/AdminMedia'
import { AdminBilling } from '@/components/admin/AdminBilling'
import { AdminWebhooks } from '@/components/admin/AdminWebhooks'
import { AdminSettings } from '@/components/admin/AdminSettings'

export type AdminSection =
  | 'overview'
  | 'leads'
  | 'projects'
  | 'blog'
  | 'automations'
  | 'ailab'
  | 'billing'
  | 'media'
  | 'webhooks'
  | 'settings'

const sectionMeta: Record<AdminSection, { label: string; icon: typeof LayoutDashboard }> = {
  overview: { label: 'Overview', icon: LayoutDashboard },
  leads: { label: 'Leads/CRM', icon: Users },
  projects: { label: 'Projects/Content', icon: FileText },
  blog: { label: 'Blog CMS', icon: BookOpen },
  automations: { label: 'Automations', icon: Bot },
  ailab: { label: 'AI Lab', icon: FlaskConical },
  billing: { label: 'Bookings & Billing', icon: Receipt },
  media: { label: 'Media', icon: ImageIcon },
  webhooks: { label: 'Webhooks', icon: Webhook },
  settings: { label: 'Site Settings', icon: Settings },
}

export function AdminView() {
  const [section, setSection] = useState<AdminSection>('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { siteTitle } = useSite().settings

  const logout = async () => {
    await postJson('/api/auth/logout', {})
    window.location.replace('/admin')
  }

  const navList = (
    <nav aria-label="Admin sections" className="flex flex-col gap-1">
      {(Object.keys(sectionMeta) as AdminSection[]).map((key) => {
        const meta = sectionMeta[key]
        const Icon = meta.icon
        const active = section === key
        return (
          <button
            key={key}
            type="button"
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              setSection(key)
              setMobileNavOpen(false)
            }}
            className={cn(
              'flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
              active
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            {meta.label}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-card">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col overflow-y-auto border-r bg-muted/40 p-4 lg:flex">
        <div className="flex items-center gap-2 px-2 py-1">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary font-mono text-sm font-bold text-primary-foreground"
          >
            {'</>'}
          </span>
          <div>
            <p className="text-sm font-semibold">Admin Dashboard</p>
            <p className="text-xs text-muted-foreground">{siteTitle}</p>
          </div>
        </div>
        <div className="mt-5 flex-1">{navList}</div>
        <Separator className="my-3" />
        <a
          href="/"
          className="flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          Back to Site
        </a>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <div className="flex shrink-0 items-center gap-3 border-b px-4 py-3 md:px-6">
            <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="Open admin navigation"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72">
                <SheetHeader>
                  <SheetTitle>Admin Dashboard</SheetTitle>
                </SheetHeader>
                <div className="px-4 pb-6">{navList}</div>
              </SheetContent>
            </Sheet>
            <h2 className="text-sm font-semibold md:text-base">{sectionMeta[section].label}</h2>
            <Button variant="ghost" size="sm" className="ml-auto h-8" onClick={logout}>
              <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
              Log out
            </Button>
          </div>

        {/* Panel content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          {section === 'overview' && <AdminOverview />}
          {section === 'leads' && <AdminLeads />}
          {section === 'projects' && <AdminProjects />}
          {section === 'blog' && <AdminBlog />}
          {section === 'automations' && <AdminAutomations />}
          {section === 'ailab' && <AdminAILab />}
          {section === 'billing' && <AdminBilling />}
          {section === 'media' && <AdminMedia />}
          {section === 'webhooks' && <AdminWebhooks />}
          {section === 'settings' && <AdminSettings />}
        </div>
      </div>
    </div>
  )
}
