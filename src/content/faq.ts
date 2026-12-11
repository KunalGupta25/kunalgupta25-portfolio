import type { Settings } from '@/lib/site-types'

export interface FaqItem { question: string; answer: string }

/** Answer-first Q&A. Written to be quoted: the first sentence answers the question on its own. */
export function faqItems(s: Settings): FaqItem[] {
  return [
    {
      question: 'What does Kunal Gupta do?',
      answer: `${s.legalName} is a ${s.role} based in ${s.location}. I build business websites, AI applications and workflow automations for businesses and teams, and I take white-label development work from agencies.`,
    },
    {
      question: 'What services do you offer?',
      answer: 'Three services: business website development, AI automation (agents, workflows and integrations built with tools such as n8n and the Model Context Protocol), and white-label development for agencies and studios. Each has its own page with the process and what you get.',
    },
    {
      question: 'How do I start a project with you?',
      answer: 'Send a brief through the Start a Project form, or book a free consultation call. Either way you get a written reply from me, usually within one working day, with questions or a first estimate.',
    },
    {
      question: 'How much does a project cost?',
      answer: 'The price depends on scope, so there is no fixed rate card. After you share a brief I send a written estimate and a payment schedule before any work starts, so you know the cost up front.',
    },
    {
      question: 'How does booking a consultation work?',
      answer: 'Pick a date and a time slot on the Book a Consultation page. Slots are shown in Indian Standard Time (IST), and a slot that is already taken or blocked cannot be chosen. You receive a confirmation from me by email.',
    },
    {
      question: 'Do you take white-label or agency work?',
      answer: 'Yes. I build under your brand for agencies and studios, and nothing I deliver is credited to me unless you want it to be. Details are on the White-Label Development page.',
    },
    {
      question: 'Are you available for internships or full-time roles?',
      answer: `My current availability: ${s.availability}. I am studying ${s.educationLine}. The For Recruiters page has my summary, skills and CV link.`,
    },
    {
      question: 'How do you handle my data?',
      answer: 'I collect only what I need to reply to you, I never sell it, and you can ask me to access, correct or delete it at any time by emailing me. The Privacy Policy and Cookie Policy explain this in full.',
    },
    {
      question: 'How can I contact you?',
      answer: `Email ${s.email}, use the contact form, or message me on LinkedIn. I aim to reply within 24 hours on working days.`,
    },
  ]
}
