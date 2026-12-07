'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { todayIST } from '@/lib/site-types'

export async function adminFetch<T = unknown>(url: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  const data = await response.json().catch(() => null)
  if (response.status === 401) window.location.assign('/admin')
  if (!response.ok) throw new Error(data?.error || 'Request failed')
  return data as T
}

/** Loads a list and exposes a mutate helper that reports errors and refreshes the public site data. */
export function useAdminData<T>(url: string, initial: T) {
  const router = useRouter()
  const [data, setData] = useState<T>(initial)
  const [loading, setLoading] = useState(true)

  const reload = useCallback(
    () =>
      adminFetch<T>(url)
        .then(setData)
        .catch((e: Error) => {
          toast.error(e.message)
        })
        .finally(() => setLoading(false)),
    [url],
  )

  useEffect(() => {
    reload()
  }, [reload])

  const mutate = useCallback(
    async (target: string, method: string, body?: unknown, success?: string) => {
      try {
        const result = await adminFetch<Record<string, unknown>>(target, method, body)
        if (success) toast.success(success)
        await reload()
        router.refresh()
        return result
      } catch (e) {
        toast.error((e as Error).message)
        return null
      }
    },
    [reload, router],
  )

  return { data, loading, mutate, reload }
}

export type Mutate = (target: string, method: string, body?: unknown, success?: string) => Promise<Record<string, unknown> | null>

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`
export const day = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
export const selectClass = 'h-10 rounded-md border bg-background px-2 text-sm'

export function ago(iso: string) {
  if (!iso) return '—'
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`
  if (minutes < 2880) return 'Yesterday'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit' })
}

export const shortDate = (iso: string) =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—'

export const postStatus = (row: ContentRow): 'Published' | 'Draft' | 'Scheduled' =>
  !row.published ? 'Draft' : String(row.data.publishAt || '') > todayIST() ? 'Scheduled' : 'Published'

export interface Lead {
  id: number; source: string; name: string; email: string; phone: string; whatsapp: string; bestTime: string; timezone: string
  company: string; service: string; message: string; notes: string; value: number | null; status: string; created: string; updated: string
}
export interface Booking {
  id: number; name: string; email: string; phone: string; whatsapp: string; bestTime: string; timezone: string; type: string
  date: string; time: string; notes: string; adminNote: string; status: string; created: string
}
export interface InvoiceItem { description: string; qty: number; rate: number }
export interface Invoice {
  id: number; number: string; client: string; email: string; address: string; service: string
  amount: number; status: string; issued: string; due: string; items: string; taxRate: number; notes: string; token: string
}
export interface Webhook {
  id: number; name: string; event: string; url: string; enabled: number; hasSecret: boolean; lastStatus: string; lastRun: string
}
export interface WebhookLog { id: number; name: string; event: string; ok: number; detail: string; created: string }
export interface Block { id: number; date: string; weekday: number; time: string; note: string }

/** wa.me link for a number stored as +<country><digits>. */
export const whatsappLink = (number: string) => `https://wa.me/${number.replace(/\D/g, '')}`
export interface ContentRow {
  slug: string; data: Record<string, unknown>; published: boolean; sort: number; updated: string
  views?: number
  hook?: { url: string; runs: number; last_run: string }
}
export interface ActivityItem { id: string; text: string; at: string }
