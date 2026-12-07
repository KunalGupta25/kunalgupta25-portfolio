'use client'

import { BEST_TIMES } from '@/lib/site-types'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export interface ContactState { code: string; phone: string; waCode: string; whatsapp: string; same: boolean; bestTime: string }
export const emptyContact: ContactState = { code: '+91', phone: '', waCode: '+91', whatsapp: '', same: true, bestTime: '' }

const COUNTRIES: [string, string][] = [
  ['+91', 'India'], ['+1', 'US / Canada'], ['+44', 'UK'], ['+61', 'Australia'], ['+971', 'UAE'], ['+65', 'Singapore'], ['+49', 'Germany'],
  ['+33', 'France'], ['+31', 'Netherlands'], ['+41', 'Switzerland'], ['+46', 'Sweden'], ['+353', 'Ireland'], ['+64', 'New Zealand'],
  ['+27', 'South Africa'], ['+234', 'Nigeria'], ['+254', 'Kenya'], ['+966', 'Saudi Arabia'], ['+974', 'Qatar'], ['+968', 'Oman'], ['+973', 'Bahrain'],
  ['+965', 'Kuwait'], ['+60', 'Malaysia'], ['+62', 'Indonesia'], ['+63', 'Philippines'], ['+66', 'Thailand'], ['+84', 'Vietnam'], ['+81', 'Japan'],
  ['+82', 'South Korea'], ['+86', 'China'], ['+852', 'Hong Kong'], ['+880', 'Bangladesh'], ['+94', 'Sri Lanka'], ['+977', 'Nepal'], ['+92', 'Pakistan'],
  ['+55', 'Brazil'], ['+52', 'Mexico'], ['+34', 'Spain'], ['+39', 'Italy'], ['+7', 'Russia'], ['+90', 'Türkiye'], ['+20', 'Egypt'],
]
const digits = (value: string) => value.replace(/\D/g, '')
const join = (code: string, number: string) => (digits(number) ? `${code}${digits(number)}` : '')

/** Validates the fields and returns an error message, or null. */
export function contactError(c: ContactState, opts: { phoneRequired: boolean; timeRequired: boolean }): string | null {
  const phone = digits(c.phone)
  if (!phone && opts.phoneRequired) return 'Please add a calling number.'
  if (phone && (phone.length < 6 || phone.length > 12)) return 'That calling number does not look right.'
  if (!c.same) {
    const wa = digits(c.whatsapp)
    if (wa && (wa.length < 6 || wa.length > 12)) return 'That WhatsApp number does not look right.'
  }
  if (opts.timeRequired && !c.bestTime) return 'Tell me when you are comfortable talking.'
  return null
}

/** The fields to merge into a form submission. */
export function contactPayload(c: ContactState) {
  return {
    phone: join(c.code, c.phone),
    whatsapp: c.same ? '' : join(c.waCode, c.whatsapp),
    whatsappSame: c.same && Boolean(digits(c.phone)),
    bestTime: c.bestTime,
    timezone: (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone } catch { return '' } })(),
  }
}

const select = 'h-10 rounded-md border border-input bg-background px-2 text-sm'

function PhoneField({ id, label, code, number, disabled, required, onCode, onNumber }: {
  id: string; label: string; code: string; number: string; disabled?: boolean; required?: boolean
  onCode: (v: string) => void; onNumber: (v: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}{required ? '' : ' (optional)'}</Label>
      <div className="flex gap-2">
        <select aria-label={`${label} country code`} className={`${select} w-[7.5rem] shrink-0`} value={code} disabled={disabled} onChange={(e) => onCode(e.target.value)}>
          {COUNTRIES.map(([c, n]) => <option key={`${c}-${n}`} value={c}>{c} {n}</option>)}
        </select>
        <Input id={id} type="tel" inputMode="tel" autoComplete={id.includes('wa') ? 'off' : 'tel-national'} value={number} disabled={disabled}
          required={required} onChange={(e) => onNumber(e.target.value)} placeholder="98765 43210" />
      </div>
    </div>
  )
}

/** Calling number, WhatsApp number (off when it is the same) and the best time to talk. */
export function ContactFields({ value, onChange, idPrefix, phoneRequired = false, timeRequired = false }: {
  value: ContactState; onChange: (v: ContactState) => void; idPrefix: string; phoneRequired?: boolean; timeRequired?: boolean
}) {
  const set = (p: Partial<ContactState>) => onChange({ ...value, ...p })
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <PhoneField id={`${idPrefix}-phone`} label="Calling number" code={value.code} number={value.phone} required={phoneRequired}
        onCode={(code) => set({ code })} onNumber={(phone) => set({ phone })} />
      <div className="flex flex-col gap-1.5">
        <PhoneField id={`${idPrefix}-wa`} label="WhatsApp number" code={value.same ? value.code : value.waCode} number={value.same ? value.phone : value.whatsapp}
          disabled={value.same} required={false} onCode={(waCode) => set({ waCode })} onNumber={(whatsapp) => set({ whatsapp })} />
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          <input type="checkbox" checked={value.same} onChange={(e) => set({ same: e.target.checked })} />
          Same as my calling number
        </label>
      </div>
      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <Label htmlFor={`${idPrefix}-time`}>When are you comfortable talking?{timeRequired ? '' : ' (optional)'}</Label>
        <select id={`${idPrefix}-time`} className={`${select} w-full`} value={value.bestTime} required={timeRequired} onChange={(e) => set({ bestTime: e.target.value })}>
          <option value="">Choose a time of day</option>
          {BEST_TIMES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <p className="text-xs text-muted-foreground">In your own time zone. I will reply on email first.</p>
      </div>
    </div>
  )
}
