import type { ProjectDetail } from '@/content/projects'
import type { BlogPost } from '@/content/blog'
import type { AutomationCaseStudy } from '@/content/automations'

export type Project = ProjectDetail
export type Post = BlogPost
export type Automation = AutomationCaseStudy
export type { Experiment } from '@/content/experiments'

export interface EducationEntry { title: string; institution: string; period: string; detail: string }
export interface ExperienceEntry { title: string; organisation: string; period: string; summary: string }

export interface Settings {
  siteTitle: string
  themeDefault: string
  email: string
  role: string
  location: string
  availability: string
  educationLine: string
  heroSubtitle: string
  positioning: string
  aboutStory: string
  recruiterSummary: string
  linkedin: string
  github: string
  twitter: string
  kofi: string
  cvUrl: string
  legalName: string
  paymentDetails: string
  skills: string[]
  certifications: string[]
  languages: string[]
  education: EducationEntry[]
  experience: ExperienceEntry[]
}

export interface SiteData {
  settings: Settings
  projects: Project[]
  posts: Post[]
  automations: Automation[]
  experiments: import('@/content/experiments').Experiment[]
}

/** Today's date in India as YYYY-MM-DD. */
export const todayIST = () => new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10)

export const BOOKING_SLOTS = ['11:00 AM IST', '2:00 PM IST', '4:00 PM IST', '6:00 PM IST']
export const CALL_TYPE_VALUES = ['project-discussion', 'technical-consultation', 'career-mentorship']
export const LEAD_STATUSES = ['New', 'In Progress', 'Qualified', 'Won', 'Lost']
export const BEST_TIMES = ['Morning (9 AM – 12 PM)', 'Afternoon (12 – 4 PM)', 'Evening (4 – 8 PM)', 'Late evening (8 – 10 PM)', 'Any time']
export const CALL_MINUTES: Record<string, number> = { 'project-discussion': 30, 'technical-consultation': 45, 'career-mentorship': 30 }
export const CALL_LABELS: Record<string, string> = {
  'project-discussion': 'Project Discussion',
  'technical-consultation': 'Technical Consultation',
  'career-mentorship': 'Career & Mentorship',
}
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const WEBHOOK_EVENTS = [
  { value: 'booking.created', label: 'New consultation booking', hint: 'Create a calendar event, email the client, ping Discord' },
  { value: 'booking.updated', label: 'Booking confirmed, changed or cancelled', hint: 'Send the client a confirmation or cancellation' },
  { value: 'contact.created', label: 'New contact form message', hint: 'Email an acknowledgement and record the reply' },
  { value: 'brief.created', label: 'New project brief', hint: 'Notify you and email the client' },
  { value: 'lead.updated', label: 'Lead changed in the admin', hint: 'Sync to a CRM or sheet' },
  { value: 'invoice.created', label: 'Invoice created', hint: 'Email the PDF link to the client' },
  { value: 'invoice.paid', label: 'Invoice marked paid', hint: 'Send a receipt' },
  { value: '*', label: 'Everything', hint: 'Every event above, for logging or other workflows' },
]
export const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Cancelled']
export const INVOICE_STATUSES = ['Pending', 'Paid']
