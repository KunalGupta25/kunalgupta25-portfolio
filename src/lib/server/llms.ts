import 'server-only'
import { faqItems } from '@/content/faq'
import { services } from '@/content/site'
import { getSiteData } from './site'
import { abs, isoDate } from './seo'

/** Plain-markdown description of the site for AI assistants and agents that choose to read it. */
export function llmsText(full: boolean): string {
  const d = getSiteData()
  const s = d.settings
  const line = (title: string, path: string, note: string) => `- [${title}](${abs(path)}): ${note.replace(/\s+/g, ' ').trim()}`
  const out: string[] = [
    `# ${s.legalName} — ${s.role}`,
    '',
    `> ${s.positioning || s.heroSubtitle}`,
    '',
    `${s.legalName} is based in ${s.location}. Availability: ${s.availability}. Education: ${s.educationLine}. Contact: ${s.email}.`,
    '',
    '## Services',
    ...services.map((x) => line(x.title, `/services/${x.slug}`, x.description)),
    '',
    '## Projects',
    ...d.projects.map((p) => line(p.title, `/projects/${p.slug}`, p.description || p.subtitle)),
    '',
    '## Writing',
    ...d.posts.map((p) => line(p.title, `/blog/${p.slug}`, `${p.excerpt} (${p.date})`)),
    '',
    '## Automation case studies',
    ...d.automations.map((a) => line(a.title, `/automation-lab/${a.slug}`, a.summary || a.tagline)),
    '',
    '## AI Lab experiments',
    ...d.experiments.map((e) => `- ${e.title}: ${e.description}`),
    '',
    '## Key pages',
    line('About', '/about', 'Background, skills and approach'),
    line('For recruiters', '/recruiters', 'Summary, skills, certifications and CV'),
    line('FAQ', '/faq', 'Answers about services, pricing, booking and data'),
    line('Contact', '/contact', `Email ${s.email}`),
    line('Privacy policy', '/privacy', 'How personal data is handled'),
    '',
    '## Links',
    ...[['LinkedIn', s.linkedin], ['GitHub', s.github], ['X', s.twitter]].filter(([, u]) => u).map(([n, u]) => `- ${n}: ${u}`),
  ]
  if (full) {
    out.push('', '## Answers', ...faqItems(s).flatMap((q) => ['', `### ${q.question}`, q.answer]))
    out.push('', '## Skills', s.skills.join(', '))
    out.push('', '## Articles in full')
    for (const p of d.posts) {
      out.push('', `### ${p.title}`, `URL: ${abs(`/blog/${p.slug}`)}`, `Published: ${isoDate(p.date) ?? p.date}`, '', p.overview)
      for (const sec of p.body) out.push('', `#### ${sec.heading}`, ...sec.paragraphs, ...(sec.bullets ?? []).map((b) => `- ${b}`))
    }
  }
  return out.join('\n') + '\n'
}
