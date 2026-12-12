'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { useTheme } from 'next-themes'

import { useSite } from '@/components/site/SiteDataContext'
import { adminFetch } from './api'
import { AvailabilityCard } from './AvailabilityCard'
import { PasswordCard } from './PasswordCard'
import { FieldList, fromForm, toForm, type Field } from './fields'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const THEME_OPTIONS = ['Light', 'Dark', 'System']
const AVAILABILITY_OPTIONS = [
  'Available for projects',
  'Limited availability',
  'Fully booked',
]

const half = (f: Field): Field => ({ ...f, half: true })

const profileGroups: { title: string; hint: string; fields: Field[] }[] = [
  { title: 'About you', hint: 'Shown on the Home, About and Recruiters pages.', fields: [
    half({ key: 'role', label: 'Role' }), half({ key: 'location', label: 'Location' }),
    { key: 'educationLine', label: 'Education (one line)' },
    { key: 'positioning', label: 'Home page statement', type: 'long' },
    { key: 'aboutStory', label: 'About page story', type: 'long' },
    { key: 'recruiterSummary', label: 'Recruiter summary', type: 'long' },
  ] },
  { title: 'Links and resume', hint: 'Used in the footer, contact page and Recruiters page.', fields: [
    half({ key: 'linkedin', label: 'LinkedIn URL' }), half({ key: 'github', label: 'GitHub URL' }),
    half({ key: 'twitter', label: 'X / Twitter URL' }), half({ key: 'kofi', label: 'Ko-fi URL' }),
    { key: 'cvUrl', label: 'Resume / CV (PDF)', type: 'pdf' },
  ] },
  { title: 'Skills and background', hint: 'One item per line.', fields: [
    half({ key: 'skills', label: 'Skills', type: 'list' }), half({ key: 'certifications', label: 'Certifications', type: 'list' }),
    { key: 'education', label: 'Education', type: 'rows', columns: ['title', 'institution', 'period', 'detail'] },
  ] },
  { title: 'Invoices', hint: 'Printed on the PDFs you send to clients.', fields: [
    { key: 'legalName', label: 'Name shown on invoices' },
    { key: 'paymentDetails', label: 'Payment details (bank, UPI…)', type: 'long' },
  ] },
]
const profileFields: Field[] = [
  ...profileGroups.flatMap((g) => g.fields),
  { key: 'languages', label: 'Languages', type: 'list' },
  { key: 'experience', label: 'Experience', type: 'rows', columns: ['title', 'organisation', 'period', 'summary'] },
]

const TABS = ['General', 'Profile', 'Availability', 'Security'] as const

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border bg-card p-5 md:p-6">
      <h4 className="font-display text-xl">{title}</h4>
      {hint ? <p className="mt-1 text-sm text-muted-foreground">{hint}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export function AdminSettings() {
  const router = useRouter()
  const { setTheme } = useTheme()
  const { settings } = useSite()
  const [form, setForm] = useState({
    siteTitle: settings.siteTitle,
    tagline: settings.heroSubtitle,
    contactEmail: settings.email,
    themeDefault: settings.themeDefault,
    availability: settings.availability,
  })
  const [profile, setProfile] = useState(() => toForm(profileFields, settings as unknown as Record<string, unknown>))
  const availabilityOptions = [...new Set([settings.availability, ...AVAILABILITY_OPTIONS])].filter(Boolean)

  const store = async (changes: Record<string, unknown>) => {
    try {
      await adminFetch('/api/admin/settings', 'POST', { ...settings, ...changes })
      toast.success('Settings saved')
      router.refresh()
      return true
    } catch (error) {
      toast.error((error as Error).message)
      return false
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const themeChanged = form.themeDefault !== settings.themeDefault
    const saved = await store({
      siteTitle: form.siteTitle,
      heroSubtitle: form.tagline,
      email: form.contactEmail,
      themeDefault: form.themeDefault,
      availability: form.availability,
    })
    // Apply a new default in this browser too; visitors who picked a theme keep their choice.
    if (saved && themeChanged) setTheme(form.themeDefault.toLowerCase())
  }

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    store(fromForm(profileFields, profile))
  }

  const [tab, setTab] = useState<(typeof TABS)[number]>('General')

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <div role="tablist" aria-label="Settings sections" className="flex gap-1 overflow-x-auto border-b">
        {TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${tab === t ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'General' && (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card title="Site details" hint="The name, tagline and email shown across the site.">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="settings-title">Site title</Label>
                  <Input id="settings-title" value={form.siteTitle} onChange={(e) => setForm({ ...form, siteTitle: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="settings-tagline">Tagline</Label>
                  <Textarea id="settings-tagline" value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} rows={3} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="settings-email">Contact email</Label>
                  <Input id="settings-email" type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} />
                </div>
              </div>
            </Card>
            <Card title="Preferences" hint="Visitors who pick their own theme keep their choice.">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="settings-theme">Theme default</Label>
                  <Select value={form.themeDefault} onValueChange={(v) => setForm({ ...form, themeDefault: v })}>
                    <SelectTrigger id="settings-theme" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>{THEME_OPTIONS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="settings-availability">Availability status</Label>
                  <Select value={form.availability} onValueChange={(v) => setForm({ ...form, availability: v })}>
                    <SelectTrigger id="settings-availability" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>{availabilityOptions.map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Shown as the badge on the home page.</p>
                </div>
              </div>
            </Card>
          </div>
          <div className="flex justify-end">
            <Button type="submit" className="cta-glow h-11">Save Settings</Button>
          </div>
        </form>
      )}

      {tab === 'Profile' && (
        <form onSubmit={saveProfile} className="space-y-6">
          {profileGroups.map((g) => (
            <Card key={g.title} title={g.title} hint={g.hint}>
              <FieldList fields={g.fields} form={profile} onChange={setProfile} />
            </Card>
          ))}
          <div className="sticky bottom-3 flex justify-end rounded-xl border bg-card/95 p-3 shadow-sm backdrop-blur">
            <Button type="submit" className="cta-glow h-11">Save Profile</Button>
          </div>
        </form>
      )}

      {tab === 'Availability' && <div className="max-w-3xl"><AvailabilityCard /></div>}
      {tab === 'Security' && <div className="max-w-xl"><PasswordCard /></div>}
    </div>
  )
}
