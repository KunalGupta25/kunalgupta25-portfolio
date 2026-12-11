'use client'

import { LegalPage, type LegalSectionData } from '@/components/site/LegalPage'
import { useSite } from '@/components/site/SiteDataContext'

const buildSections = (contact: { email: string }): LegalSectionData[] => [
  {
    id: 'overview',
    title: 'Overview',
    paragraphs: [
      'Privacy matters. This policy explains what information kunalgupta25.me collects, how it is used, and the choices you have. The short version: I collect only what is needed to respond to you, I never sell your data, and you can ask me to delete it at any time.',
      'This policy applies to the website kunalgupta25.me and every form on it — contact messages, project briefs, and consultation bookings. I handle personal data in line with India\'s Digital Personal Data Protection Act, 2023. It does not cover third-party services linked from this site; those have their own policies.',
    ],
  },
  {
    id: 'information-i-collect',
    title: 'Information I Collect',
    paragraphs: [
      'I collect the minimum information required to understand your request and reply to it. There are no tracking ads or third-party analytics; the site only counts how often each article is opened, without identifying anyone. Form submissions are stored in this site\'s own database. Your browser keeps your theme choice and any unsent project brief draft.',
    ],
    bullets: [
      'Identity and contact details you provide — such as your name, email address, and any other contact information you choose to share.',
      'Project details or messages you share — briefs, ideas, budgets, timelines, files, and the content of conversations about your work.',
      'Information you submit through forms — for example, a preferred consultation date, time slot, and any pre-call notes.',
      'Phone number, WhatsApp number and best time to reach you, if you choose to give them on a form.',
      'Billing details for clients — name, email, billing address and payment records — kept so invoices and accounts are accurate.',
      'Technical data your browser sends by default, such as IP address and user agent, when needed to keep the site secure and reliable.',
    ],
  },
  {
    id: 'how-i-use-information',
    title: 'How I Use Information',
    paragraphs: [
      'Your information is used only for the purpose it was shared for, and for the basic operation of this site.',
    ],
    bullets: [
      'To respond to your messages, project briefs, and booking requests.',
      'To prepare proposals, estimates, and consultation calls you asked for.',
      'To deliver and support projects you engage me for, and to keep records required for billing.',
      'To keep the site secure, for example by limiting repeated form submissions and sign-in attempts.',
      'To pass your submission to the automation tools I run (for example a workflow that notifies me or logs the request), so that I can answer you promptly.',
    ],
  },
  {
    id: 'data-sharing',
    title: 'Data Sharing',
    paragraphs: [
      'I do not sell, rent, or trade your personal information. Ever.',
      'Your details are shared only with the services required to run the site and deliver work — such as email hosting, calendar scheduling, and payment providers — and only to the extent needed for them to function. When a project involves your team, an agency, or a white-label partner, information is shared strictly within that engagement.',
      'Information may be disclosed if the law requires it — for example, in response to a valid legal request.',
      'This site is hosted on a server I control, and my service providers may process data outside India. I choose providers that protect data appropriately.',
    ],
  },
  {
    id: 'retention-and-security',
    title: 'Retention and Security',
    paragraphs: [
      'I keep messages and briefs only as long as needed to deal with your request and any resulting project, and billing records for as long as accounting and tax rules require. After that they are deleted.',
      'Access to the admin area is limited to me and protected by a password. I take reasonable steps to protect your data, but no system is completely secure, so please do not send passwords or highly sensitive information through the forms.',
    ],
  },
  {
    id: 'cookies-and-children',
    title: 'Cookies and Children',
    paragraphs: [
      'The site uses only a few essential items stored in your browser. They are listed in the Cookie Policy.',
      'The site is not aimed at children under 18, and I do not knowingly collect their data. If you believe a child has sent me information, email me and I will delete it.',
    ],
  },
  {
    id: 'your-rights',
    title: 'Your Rights',
    paragraphs: [
      'You have real control over your data, and exercising these rights is as simple as sending one email.',
    ],
    bullets: [
      'Access — ask what information about you I hold and receive a copy of it.',
      'Correction — ask me to fix details that are inaccurate or incomplete.',
      'Deletion — ask me to delete your information; I will remove it unless I am legally required to keep it.',
      'Withdrawal — withdraw consent for future communication at any time, without affecting past processing.',
      'Grievance — if you are unhappy with how I handled your data, email me and I will respond. You may also approach the Data Protection Board of India under the Digital Personal Data Protection Act, 2023.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    paragraphs: [
      `Questions about this policy, or any request under "Your Rights", can be sent to ${contact.email}. I aim to respond within 24 hours on working days.`,
    ],
  },
]

export function PrivacyView() {
  const { settings } = useSite()
  const sections = buildSections(settings)
  return <LegalPage title="Privacy Policy" updated="Dec 10, 2026" sections={sections} />
}
