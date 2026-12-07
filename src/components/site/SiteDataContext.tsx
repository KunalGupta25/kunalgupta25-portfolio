'use client'

import { createContext, useContext } from 'react'
import type { SiteData } from '@/lib/site-types'

const SiteDataContext = createContext<SiteData | null>(null)

export const SiteDataProvider = SiteDataContext.Provider

export function useSite(): SiteData {
  const data = useContext(SiteDataContext)
  if (!data) throw new Error('useSite must be used inside SiteDataProvider')
  return data
}
