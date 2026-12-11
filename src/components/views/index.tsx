'use client'

import { AboutView } from '@/components/views/AboutView'
import { AILabView } from '@/components/views/AILabView'
import { AutomationDetailView } from '@/components/views/AutomationDetailView'
import { AutomationLabView } from '@/components/views/AutomationLabView'
import { BlogDetailView } from '@/components/views/BlogDetailView'
import { BlogView } from '@/components/views/BlogView'
import { BookConsultationView } from '@/components/views/BookConsultationView'
import { ContactView } from '@/components/views/ContactView'
import { HomeView } from '@/components/views/HomeView'
import { PlaceholderView } from '@/components/views/PlaceholderView'
import { PrivacyView } from '@/components/views/PrivacyView'
import { ProjectDetailView } from '@/components/views/ProjectDetailView'
import { ProjectsView } from '@/components/views/ProjectsView'
import { RecruitersView } from '@/components/views/RecruitersView'
import { ServiceDetailView } from '@/components/views/ServiceDetailView'
import { ServicesView } from '@/components/views/ServicesView'
import { StartProjectView } from '@/components/views/StartProjectView'
import { CookiesView, DisclaimerView, RefundsView } from '@/components/views/MoreLegalViews'
import { FaqView } from '@/components/views/FaqView'
import { TermsView } from '@/components/views/TermsView'

/** Route switch. The first URL segment decides the view; the second (when present) is a slug for detail views. */
export function RouteSwitch({ segments }: { segments: string[] }) {
  const root = segments[0] ?? 'home'
  const slug = segments[1]

  switch (root) {
    case 'home':
      return <HomeView />
    case 'about':
      return <AboutView />
    case 'recruiters':
      return <RecruitersView />
    case 'projects':
      return slug ? <ProjectDetailView slug={slug} /> : <ProjectsView />
    case 'services':
      return slug ? <ServiceDetailView slug={slug} /> : <ServicesView />
    case 'automation-lab':
      return slug ? <AutomationDetailView slug={slug} /> : <AutomationLabView />
    case 'ai-lab':
      return <AILabView />
    case 'blog':
      return slug ? <BlogDetailView slug={slug} /> : <BlogView />
    case 'contact':
      return <ContactView />
    case 'start-project':
      return <StartProjectView />
    case 'book-consultation':
      return <BookConsultationView />
    case 'privacy':
      return <PrivacyView />
    case 'terms':
      return <TermsView />
    case 'cookies':
      return <CookiesView />
    case 'refunds':
      return <RefundsView />
    case 'disclaimer':
      return <DisclaimerView />
    case 'faq':
      return <FaqView />
    default:
      return <PlaceholderView route={root} />
  }
}
