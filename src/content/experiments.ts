/** Starter AI Lab experiments. They seed the database once; after that they are edited in the admin. */
export interface Experiment {
  slug: string
  title: string
  tags: string[]
  description: string
  /** In-site link such as #/projects/my-project, or a full https:// address. */
  href: string
  gradient: string
  glyph: string
  /** Optional cover image, usually an upload under /media/. */
  image?: string
}

/** Presets only: Tailwind needs to see every class name in the source to include it. */
export const EXPERIMENT_GRADIENTS = [
  'from-brass via-bronze to-ink',
  'from-bronze via-brass to-night',
  'from-ink via-pine to-fir',
  'from-fir via-pine to-ink',
  'from-ink via-fir to-pine',
]

export const defaultExperiments: Experiment[] = [
  {
    slug: 'agentic-research-assistant',
    title: 'Agentic Research Assistant',
    tags: ['RAG'],
    description:
      'An agent that researches a topic end to end, searching sources, extracting findings with per-claim citations, and assembling a structured brief.',
    href: '#/projects/agentic-research-assistant',
    gradient: 'from-brass via-bronze to-ink',
    glyph: '<research/>',
  },
  {
    slug: 'personal-knowledge-agent',
    title: 'Personal Knowledge Agent',
    tags: ['MCP', 'Knowledge'],
    description:
      'A personal AI agent connected to my notes, highlights and project docs through MCP, with grounded answers from my own knowledge base.',
    href: '#/projects/personal-knowledge-agent',
    gradient: 'from-bronze via-brass to-night',
    glyph: '<agent/>',
  },
  {
    slug: 'ai-coding-companion',
    title: 'AI Coding Companion',
    tags: ['Tools', 'VS Code', 'Agents'],
    description:
      'An editor-integrated assistant experiment exploring tool use and agentic coding patterns; more writing on the blog.',
    href: '#/blog',
    gradient: 'from-ink via-pine to-fir',
    glyph: '<companion/>',
  },
]
