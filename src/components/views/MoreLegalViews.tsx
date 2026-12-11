'use client'

import { LegalPage, type LegalSectionData } from '@/components/site/LegalPage'
import { useSite } from '@/components/site/SiteDataContext'

const UPDATED = 'Dec 10, 2026'

/* --------------------------------- Cookies -------------------------------- */

const cookieSections = (email: string): LegalSectionData[] => [
  {
    id: 'overview',
    title: 'Overview',
    paragraphs: [
      'This site does not use advertising, tracking or analytics cookies, so there is no cookie banner to click through. This page lists the few things that are stored in your browser and why.',
      'A cookie is a small file a website asks your browser to keep. Browsers also offer "local storage" and "session storage", which work in a similar way. Both are covered here.',
    ],
  },
  {
    id: 'what-is-stored',
    title: 'What this site stores',
    bullets: [
      'Theme choice (local storage, key "theme"): remembers whether you picked the light or dark theme. It never leaves your browser.',
      'Project brief draft (local storage): if you start the Start a Project form, your unsent answers are saved on your device so a refresh does not lose them. It is removed when you send the brief, and it is never sent anywhere until you press send.',
      'Article view marker (session storage): stops one visit from counting the same article twice. It disappears when you close the tab.',
      'Sign-in cookie (HttpOnly cookie): set only when the site owner signs in to the admin area. Visitors never receive it.',
    ],
  },
  {
    id: 'what-is-not-stored',
    title: 'What this site does not do',
    bullets: [
      'No advertising or retargeting cookies.',
      'No third-party analytics. The only statistic kept is a bare count of how often each article is opened, with nothing about who opened it.',
      'No social media tracking pixels.',
    ],
  },
  {
    id: 'third-party-content',
    title: 'Third-party content',
    paragraphs: [
      'Some project pages can show a live preview of another website inside a frame, and some pages link out to services such as LinkedIn, GitHub and Ko-fi. Those sites are run by other people and may set their own cookies once you load or visit them. Their policies apply to them, not this page.',
    ],
  },
  {
    id: 'your-choices',
    title: 'Your choices',
    paragraphs: [
      'You can delete the items above at any time in your browser settings (look for "clear site data"). The site keeps working; it will simply forget your theme and any saved draft.',
      `Questions about this policy can be sent to ${email}.`,
    ],
  },
]

export function CookiesView() {
  const { settings } = useSite()
  return <LegalPage title="Cookie Policy" updated={UPDATED} sections={cookieSections(settings.email)} />
}

/* --------------------------------- Refunds -------------------------------- */

const refundSections = (email: string): LegalSectionData[] => [
  {
    id: 'overview',
    title: 'Overview',
    paragraphs: [
      'This page explains how consultations, payments, cancellations and refunds work for services bought from kunalgupta25.me. A signed proposal or agreement for your project takes priority over this page wherever the two differ.',
    ],
  },
  {
    id: 'consultations',
    title: 'Consultation calls',
    bullets: [
      'Consultation calls are free.',
      'Times are shown in Indian Standard Time (IST). Please check the converted time for your location before you book.',
      'To cancel or reschedule, reply to your confirmation or email me as early as you can. Cancelling frees the slot for someone else; there is no charge.',
      'If I need to move a call, I will tell you as soon as I know and offer another time.',
    ],
  },
  {
    id: 'estimates-and-payments',
    title: 'Estimates and payments',
    bullets: [
      'Every project starts with a written estimate that states what is included, the price and the payment schedule. Work begins once you accept it.',
      'Invoices show the amount, due date and payment details. Payment is due by the date on the invoice.',
      'Prices are quoted in the currency stated on the estimate. Taxes, where they apply, are shown separately on the invoice.',
    ],
  },
  {
    id: 'cancelling-a-project',
    title: 'Cancelling a project',
    bullets: [
      'You can cancel a project at any time by telling me in writing.',
      'You pay for work completed up to the day you cancel, plus any third-party costs already committed on your behalf (for example a domain or paid licence).',
      'Anything you have paid for beyond that work is refunded.',
      'Files and work completed up to that point are handed over once the outstanding amount is settled.',
    ],
  },
  {
    id: 'refunds',
    title: 'Refunds',
    bullets: [
      'If I cannot deliver what the estimate describes, you are entitled to a refund of the part not delivered.',
      'If delivered work does not match the agreed scope, I will fix it at no extra charge. If it cannot be fixed, the affected part is refunded.',
      'Work you have accepted, changes outside the agreed scope and third-party costs already paid out are not refundable.',
      'Approved refunds are paid back to the original payment method or account within 7 working days.',
    ],
  },
  {
    id: 'ongoing-services',
    title: 'Hosting and ongoing support',
    paragraphs: [
      'If you have a monthly arrangement (hosting, maintenance or support), you can stop it at the end of any billing period by telling me before the next invoice. Periods already paid are not refunded unless the service was not provided.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    paragraphs: [`To cancel, reschedule or ask about a refund, email ${email}. I aim to reply within 24 hours on working days.`],
  },
]

export function RefundsView() {
  const { settings } = useSite()
  return <LegalPage title="Refund & Cancellation Policy" updated={UPDATED} sections={refundSections(settings.email)} />
}

/* ------------------------------- Disclaimer ------------------------------- */

const disclaimerSections = (email: string): LegalSectionData[] => [
  {
    id: 'general',
    title: 'General information',
    paragraphs: [
      'The articles, case studies and experiments on this site share my own experience and opinions. They are for general information and are not professional, legal, financial or security advice. Technology changes quickly, so something that was accurate when published may not be today.',
    ],
  },
  {
    id: 'experiments',
    title: 'AI Lab and automation examples',
    paragraphs: [
      'Experiments in the AI Lab and Automation Lab are shown as they were built, without warranty. AI systems can produce wrong or incomplete output, so check results before relying on them, especially for anything that affects money, health, safety or legal rights.',
      'Metrics and results in case studies describe specific projects in specific conditions. Your results will differ and are not guaranteed.',
    ],
  },
  {
    id: 'external-links',
    title: 'External links and embedded sites',
    paragraphs: [
      'Links and live previews point to websites that other people own and run. I do not control their content, availability or privacy practices and am not responsible for them. Names and logos belong to their owners and appear only to describe work I did or tools I use.',
    ],
  },
  {
    id: 'availability',
    title: 'Availability and statements about the future',
    paragraphs: [
      'Statements about my availability, plans or upcoming work reflect my intentions at the time of writing and may change.',
    ],
  },
  {
    id: 'contact',
    title: 'Contact',
    paragraphs: [`If you spot something inaccurate, please email ${email} and I will correct it.`],
  },
]

export function DisclaimerView() {
  const { settings } = useSite()
  return <LegalPage title="Disclaimer" updated={UPDATED} sections={disclaimerSections(settings.email)} />
}
