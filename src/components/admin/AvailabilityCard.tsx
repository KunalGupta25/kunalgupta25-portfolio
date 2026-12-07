'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { BOOKING_SLOTS, WEEKDAYS, todayIST } from '@/lib/site-types'
import { cn } from '@/lib/utils'
import { selectClass, shortDate, useAdminData, type Block } from './api'

/** Days or time slots when no one can book a call. */
export function AvailabilityCard() {
  const { data: blocks, mutate } = useAdminData<Block[]>('/api/admin/blocks', [])
  const [mode, setMode] = useState<'date' | 'weekday'>('date')
  const [date, setDate] = useState('')
  const [weekday, setWeekday] = useState('0')
  const [time, setTime] = useState('')
  const [note, setNote] = useState('')

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    const body = { time, note, ...(mode === 'date' ? { date } : { weekday: Number(weekday) }) }
    if (await mutate('/api/admin/blocks', 'POST', body, 'Time blocked')) { setDate(''); setNote('') }
  }
  const describe = (b: Block) => `${b.date ? shortDate(b.date) : `Every ${WEEKDAYS[b.weekday]}`} · ${b.time ? b.time : 'All day'}`

  return (
    <div className="rounded-xl border bg-card p-5 md:p-6">
      <h4 className="font-display text-xl">Availability</h4>
      <p className="mt-1 text-sm text-muted-foreground">
        Block a day, a single time slot, or a repeating weekday. Blocked times show as unavailable on the booking page. Slots that are already booked are filled automatically.
      </p>
      <form onSubmit={add} className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="blk-mode">Block</Label>
          <select id="blk-mode" className={cn(selectClass, 'w-full')} value={mode} onChange={(e) => setMode(e.target.value as 'date' | 'weekday')}>
            <option value="date">A specific date</option>
            <option value="weekday">Every week on…</option>
          </select>
        </div>
        <div className="space-y-1.5">
          {mode === 'date' ? (
            <>
              <Label htmlFor="blk-date">Date</Label>
              <Input id="blk-date" type="date" required min={todayIST()} value={date} onChange={(e) => setDate(e.target.value)} />
            </>
          ) : (
            <>
              <Label htmlFor="blk-weekday">Weekday</Label>
              <select id="blk-weekday" className={cn(selectClass, 'w-full')} value={weekday} onChange={(e) => setWeekday(e.target.value)}>
                {WEEKDAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}
              </select>
            </>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="blk-time">Time slot (IST)</Label>
          <select id="blk-time" className={cn(selectClass, 'w-full')} value={time} onChange={(e) => setTime(e.target.value)}>
            <option value="">All day</option>
            {BOOKING_SLOTS.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="blk-note">Reason (only you see this)</Label>
          <Input id="blk-note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Travelling" />
        </div>
        <div className="sm:col-span-2"><Button type="submit" variant="secondary">Block this time</Button></div>
      </form>

      {blocks.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Nothing blocked. Every free slot can be booked.</p> : (
        <ul className="mt-4 divide-y text-sm">
          {blocks.map((b) => (
            <li key={b.id} className="flex items-center justify-between gap-3 py-2">
              <span>{describe(b)}{b.note ? <span className="text-muted-foreground"> · {b.note}</span> : null}</span>
              <Button variant="ghost" size="icon" aria-label={`Remove block: ${describe(b)}`} onClick={() => mutate(`/api/admin/blocks?id=${b.id}`, 'DELETE', undefined, 'Block removed')}>
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
