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

const profileFields: Field[] = [
  { key: 'role', label: 'Role' },
  { key: 'legalName', label: 'Name shown on invoices' },
  { key: 'paymentDetails', label: 'Payment details printed on invoices (bank, UPI…)', type: 'long' },
  { key: 'location', label: 'Location' },
  { key: 'educationLine', label: 'Education (one line)' },
  { key: 'positioning', label: 'Home page statement', type: 'long' },
  { key: 'aboutStory', label: 'About page story', type: 'long' },
  { key: 'recruiterSummary', label: 'Recruiter summary', type: 'long' },
  { key: 'linkedin', label: 'LinkedIn URL' },
  { key: 'github', label: 'GitHub URL' },
  { key: 'twitter', label: 'X / Twitter URL' },
  { key: 'kofi', label: 'Ko-fi URL' },
  { key: 'cvUrl', label: 'Resume / CV (PDF)', type: 'pdf' },
  { key: 'skills', label: 'Skills', type: 'list' },
  { key: 'certifications', label: 'Certifications', type: 'list' },
  { key: 'languages', label: 'Languages', type: 'list' },
  { key: 'education', label: 'Education', type: 'rows', columns: ['title', 'institution', 'period', 'detail'] },
  { key: 'experience', label: 'Experience', type: 'rows', columns: ['title', 'organisation', 'period', 'summary'] },
]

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

  return (
    <div className="max-w-2xl space-y-4">
      <div className="rounded-xl border bg-card p-5 md:p-6">
        <h4 className="font-display text-xl">Site Settings</h4>
        <p className="mt-1 text-sm text-muted-foreground">
          Global settings for the portfolio site.
        </p>
        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="settings-title">Site title</Label>
            <Input
              id="settings-title"
              value={form.siteTitle}
              onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-tagline">Tagline</Label>
            <Textarea
              id="settings-tagline"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              rows={2}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="settings-email">Contact email</Label>
            <Input
              id="settings-email"
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="settings-theme">Theme default</Label>
              <Select
                value={form.themeDefault}
                onValueChange={(v) => setForm({ ...form, themeDefault: v })}
              >
                <SelectTrigger id="settings-theme">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {THEME_OPTIONS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="settings-availability">Availability status</Label>
              <Select
                value={form.availability}
                onValueChange={(v) => setForm({ ...form, availability: v })}
              >
                <SelectTrigger id="settings-availability">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {availabilityOptions.map((a) => (
                    <SelectItem key={a} value={a}>
                      {a}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button type="submit" className="cta-glow h-11">
            Save Settings
          </Button>
        </form>
      </div>

      <AvailabilityCard />
      <PasswordCard />

      <form onSubmit={saveProfile} className="space-y-4 rounded-xl border bg-card p-5 md:p-6">
        <h4 className="font-display text-xl">Profile details</h4>
        <FieldList fields={profileFields} form={profile} onChange={setProfile} />
        <Button type="submit" variant="secondary" className="h-11">
          Save Profile
        </Button>
      </form>
    </div>
  )
}
