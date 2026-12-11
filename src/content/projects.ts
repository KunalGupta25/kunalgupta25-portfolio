import { projects as flagshipBase } from '@/content/site'

/* ---------------------------------- Types --------------------------------- */

export type ProjectCategory = 'AI & Automation' | 'Web Apps' | 'Tools & Productivity'

export interface ProjectMetric {
  value: string
  label: string
}

export interface FlowStep {
  label: string
  detail: string
}

export interface ProjectScreenshot {
  /** Fake browser tab / address bar label for the CSS-built screenshot panel */
  title: string
  caption: string
}

export interface ProjectDetail {
  slug: string
  title: string
  subtitle: string
  description: string
  tags: string[]
  /** Tailwind gradient classes for the CSS cover art */
  coverGradient: string
  /** Cover image, usually an upload under /media/. */
  image?: string
  gallery?: string[]
  /** Which preview the project page shows: the media gallery or an embedded website. One at a time. */
  previewMode?: 'media' | 'embed'
  /** https:// address shown in a frame when previewMode is 'embed'. */
  previewUrl?: string
  /** Glyph rendered on the cover art */
  glyph: string
  featured: boolean
  /** Show on the Recruiters page. When no project has this set, featured projects are shown there. */
  recruiter?: boolean
  category: ProjectCategory
  timeline: string
  role: string
  stack: string[]
  overview: string
  challenge: string
  challengePoints: string[]
  solution: string
  solutionPoints: string[]
  screenshots: ProjectScreenshot[]
  /** Architecture highlights rendered as a flow of chips with arrows */
  flow: FlowStep[]
  metrics: ProjectMetric[]
  /** Optional external actions; demo site links to hash routes instead */
  liveUrl?: string
  codeUrl?: string
}

export const projectCategories: ProjectCategory[] = [
  'AI & Automation',
  'Web Apps',
  'Tools & Productivity',
]

/* ----------------------------- Shared helpers ----------------------------- */

const base = (slug: string) => flagshipBase.find((p) => p.slug === slug)

/* ----------------------------- Flagship detail ---------------------------- */

const anilAgroBase = base('anil-agro')
const plexiBase = base('plexi-ai-study-hub')
const noterootBase = base('noteroot-ai')
const experimentsBase = base('ai-experiments')

if (!anilAgroBase || !plexiBase || !noterootBase || !experimentsBase) {
  throw new Error('Flagship projects missing from site.ts')
}

/* --------------------------------- Projects ------------------------------- */

export const allProjects: ProjectDetail[] = [
  {
    ...plexiBase,
    description:
      'An open-source AI study assistant that organizes semester study materials and answers questions grounded in them, using the AI provider you choose.',
    tags: ['AI Platform', 'RAG', 'MCP', 'Open Source'],
    category: 'AI & Automation',
    timeline: 'Sep 2024 – present',
    role: 'Creator & Maintainer',
    stack: ['Next.js', 'TypeScript', 'Cloudflare Workers', 'Python', 'LlamaIndex', 'MCP'],
    overview:
      'Plexi is a student-focused AI study assistant I created and maintain. It organizes semester-wise study materials (PDFs and presentations) alongside a chat that answers from the subject you have selected, so you can explain topics, summarize chapters or generate practice questions.',
    challenge:
      'Course notes are scattered, and a general chatbot does not know what your syllabus actually covers.',
    challengePoints: [
      'Study materials spread across many places',
      'Answers need to come from the course material',
      'Students need to be able to use free AI providers',
    ],
    solution:
      'A material hub with a built-in document viewer, plus a context-aware chat that searches the selected subject before answering. Users bring their own key for Gemini, Groq, Mistral, Anthropic, OpenAI or OpenRouter.',
    solutionPoints: [
      'Browse and view materials by semester and subject',
      'Chat grounded in the selected course material',
      'Bring-your-own-key support for six AI providers',
      'Web app, Windows and Android downloads, plus MCP access',
    ],
    screenshots: [],
    flow: [],
    metrics: [],
    liveUrl: 'https://plexi.cosmeta.tech',
    codeUrl: 'https://github.com/KunalGupta25/plexi',
  },
  {
    ...anilAgroBase,
    category: 'Web Apps',
    timeline: '4 weeks',
    role: 'Designer & Developer',
    stack: ['Next.js', 'Tailwind CSS', 'SEO', 'Vercel'],
    overview:
      'A clean, professional business website for a coconut and agro export business. The site presents the product catalogue and export capabilities with credibility, ranks for key product searches, and turns visitors into lead enquiries through clear contact paths.',
    challenge:
      'The business had no web presence and relied entirely on word of mouth. Buyers searching for agro exporters could not find them, and enquiries arrived through scattered channels with no structure.',
    challengePoints: [
      'No existing website or search visibility',
      'Product catalogue scattered across PDFs and WhatsApp',
      'Enquiries arriving through unstructured channels',
    ],
    solution:
      'I designed and built a fast, SEO-ready marketing site: structured product pages for each export item, a company profile that builds trust with buyers, and enquiry forms wired straight to email and WhatsApp. Everything ships with proper metadata, sitemap, and schema markup.',
    solutionPoints: [
      'Structured product catalogue with per-item pages',
      'SEO foundation: metadata, schema.org markup, sitemap',
      'Lead enquiry forms routed to email and WhatsApp',
    ],
    screenshots: [
      { title: 'anilagro.in / home', caption: 'Editorial hero with export catalogue highlights and trust signals.' },
      { title: 'anilagro.in / products', caption: 'Product catalogue with per-item enquiry buttons.' },
    ],
    flow: [
      { label: 'Visitor', detail: 'Arrives from organic search or referral' },
      { label: 'Product Pages', detail: 'Structured, SEO-indexed catalogue' },
      { label: 'Enquiry Form', detail: 'Lead routed to email and WhatsApp' },
    ],
    metrics: [
      { value: '4 wks', label: 'Design to launch' },
      { value: 'Schema', label: 'Structured data for search engines' },
      { value: 'Email + WhatsApp', label: 'Enquiry routing built in' },
    ],
  },
  {
    ...noterootBase,
    description:
      'A privacy-first knowledge management app that combines markdown editing, a bi-directional knowledge graph and AI copilots, and keeps working offline.',
    category: 'Tools & Productivity',
    timeline: 'Active',
    role: 'Creator',
    stack: ['React 19', 'TypeScript', 'FastAPI', 'MongoDB', 'Neo4j', 'IndexedDB'],
    overview:
      'NoteRoot AI is a local-capable second brain. Notes are written to the browser first and synced to the cloud, linked with [[wikilinks]] into a knowledge graph, and searchable by an AI copilot that cites the notes it used.',
    challenge:
      'Cloud-only note tools stall without a connection, and AI answers about your own notes are only useful if you can check them.',
    challengePoints: [
      'Editing has to work offline',
      'Accounts sharing a browser must stay isolated',
      'AI answers need links back to the source note',
    ],
    solution:
      'A local-first editor backed by IndexedDB with background sync, a graph view built with Cytoscape.js, and retrieval over Neo4j vector indexes with clickable citations.',
    solutionPoints: [
      'Local-first storage with user-scoped namespaces',
      'Bi-directional knowledge graph from wikilinks',
      'Retrieval-augmented copilot with citations',
      'Bring-your-own-key AI and a plugin system',
    ],
    screenshots: [],
    flow: [
      { label: 'Capture', detail: 'Notes are saved locally in IndexedDB' },
      { label: 'Sync', detail: 'Changes replicate to the FastAPI backend in the background' },
      { label: 'Embed', detail: 'Note chunks are indexed in Neo4j' },
      { label: 'Ask', detail: 'The copilot answers with citations into your notes' },
    ],
    metrics: [],
    liveUrl: 'https://noteroot-ai.vercel.app',
    codeUrl: 'https://github.com/KunalGupta25/NoterootAI',
  },
  {
    ...experimentsBase,
    category: 'AI & Automation',
    timeline: 'Ongoing',
    role: 'Researcher & Builder',
    stack: ['Python', 'TypeScript', 'LLM APIs', 'MCP'],
    overview:
      'A space for exploring, testing and prototyping AI ideas, tools and capabilities — from quick prompt experiments to full agentic workflows. Every experiment is documented with what worked, what broke, and what it taught me.',
    challenge:
      'AI moves faster than any curriculum. The only way to keep up is deliberate, hands-on experimentation — but experiments need structure or they produce nothing reusable.',
    challengePoints: [
      'Rapidly shifting tooling and model landscape',
      'Experiments must produce reusable artifacts, not just notes',
    ],
    solution:
      'I run the lab as a portfolio of small, shippable experiments: each one gets a hypothesis, a working demo, and a write-up. The best experiments graduate into real projects like Plexi AI Study Hub and the Agentic Research Assistant.',
    solutionPoints: [
      'Hypothesis-driven experiment format with write-ups',
      'Working demos for every experiment',
      'Graduation path from experiment to production project',
    ],
    screenshots: [
      { title: 'lab / experiments', caption: 'Experiment index with hypothesis, status, and demo links.' },
    ],
    flow: [
      { label: 'Hypothesis', detail: 'Small, testable question' },
      { label: 'Prototype', detail: 'Working demo in days, not weeks' },
      { label: 'Write-up', detail: 'Documented results and learnings' },
    ],
    metrics: [
      { value: '100%', label: 'Experiments documented with write-ups' },
      { value: '2', label: 'Graduated to production projects' },
    ],
  },
  {
    slug: 'invoice-processing-automation',
    title: 'Invoice Processing Automation',
    subtitle: 'Business Automation',
    description:
      'An automation that reads incoming invoices, extracts the line items, validates totals and files everything, with no more manual entry.',
    tags: ['Automation', 'n8n', 'AI Extraction', 'Accounting'],
    coverGradient: 'from-pine via-fir to-ink',
    glyph: '<invoice/>',
    featured: false,
    category: 'AI & Automation',
    timeline: '2 weeks',
    role: 'Automation Developer',
    stack: ['n8n', 'OpenAI API', 'Google Sheets', 'Email Parsing'],
    overview:
      'A small business was processing every invoice by hand: open the PDF, copy fields into a sheet, cross-check totals, forward for approval. I built an automation that watches the inbox, extracts structured data with AI, validates it, and files everything automatically.',
    challenge:
      'Invoices arrive in different formats — PDF, scans, email tables — and manual entry was consuming hours every week while introducing copy-paste errors into the books.',
    challengePoints: [
      'Inconsistent invoice formats and layouts',
      'Hours of weekly manual data entry',
      'Human copy-paste errors in accounting records',
    ],
    solution:
      'An n8n workflow triggers on new email attachments, uses an AI extraction step to pull vendor, line items and totals into structured JSON, validates totals against the document, and appends a normalized row to the accounting sheet with the original file attached.',
    solutionPoints: [
      'Email trigger with attachment parsing',
      'AI extraction of vendor, line items and totals',
      'Validation pass with exception queue for mismatches',
    ],
    screenshots: [
      { title: 'n8n / workflow', caption: 'End-to-end invoice workflow: trigger, extract, validate, file.' },
    ],
    flow: [
      { label: 'Invoice Email', detail: 'Watched inbox with attachment capture' },
      { label: 'AI Extraction', detail: 'Structured JSON from any format' },
      { label: 'Validation', detail: 'Totals checked, exceptions flagged' },
      { label: 'Filing', detail: 'Sheet row + archived document' },
    ],
    metrics: [
      { value: '2 wks', label: 'Build time' },
      { value: 'Any format', label: 'PDF, scans and email tables in one pipeline' },
      { value: 'Exception queue', label: 'Human review only for validation mismatches' },
    ],
  },
  {
    slug: 'ai-lead-qualification',
    title: 'AI Lead Qualification',
    subtitle: 'Sales Automation',
    description:
      'An automation that enriches and scores every new lead with AI, routes the hot ones to sales in minutes, and logs the rest for nurture.',
    tags: ['Automation', 'AI Scoring', 'CRM', 'Zapier'],
    coverGradient: 'from-bronze via-brass to-night',
    glyph: '<leads/>',
    featured: false,
    category: 'AI & Automation',
    timeline: '1 week',
    role: 'Automation Developer',
    stack: ['n8n', 'Zapier', 'LLM APIs', 'HubSpot CRM'],
    overview:
      'Sales teams drown in unqualified leads while hot prospects wait hours for a reply. This automation enriches each new lead, scores fit with AI, routes qualified leads to sales in under five minutes, and enrolls the rest in nurture.',
    challenge:
      'Every lead was manually reviewed — a 15-hour weekly grind. Response time to good leads stretched to hours, and follow-ups slipped through the cracks.',
    challengePoints: [
      'Manual lead triage eating 15 hrs/week',
      'Slow first response to high-intent leads',
      'No consistent qualification criteria',
    ],
    solution:
      'New leads are enriched with company and role data, scored by an AI qualification step against explicit criteria, and routed: qualified leads hit the sales pipeline with a drafted context brief, the rest enter a nurture sequence. Everything is logged to the CRM.',
    solutionPoints: [
      'Automatic enrichment of every new lead',
      'AI scoring against transparent qualification criteria',
      'Routing: sales pipeline with context brief, or nurture sequence',
    ],
    screenshots: [
      { title: 'n8n / lead flow', caption: 'Lead workflow: enrich, qualify, route, log.' },
    ],
    flow: [
      { label: 'New Lead', detail: 'Captured from forms and inbound channels' },
      { label: 'Enrich', detail: 'Company, role and intent data appended' },
      { label: 'AI Qualification', detail: 'Scored against explicit fit criteria' },
      { label: 'Route to Sales', detail: 'Pipeline entry with context brief, or nurture' },
    ],
    metrics: [
      { value: '1 wk', label: 'Build time' },
      { value: 'Explicit criteria', label: 'Scoring is transparent, not a black box' },
      { value: 'Every lead', label: 'Enriched and scored on arrival' },
    ],
  },
  {
    slug: 'content-repurposing-engine',
    title: 'Content Repurposing Engine',
    subtitle: 'Marketing Automation',
    description:
      'One long-form piece becomes a week of platform-native content: posts, threads and newsletters generated, reviewed and scheduled automatically.',
    tags: ['Automation', 'Content AI', 'Scheduling', 'n8n'],
    coverGradient: 'from-ink via-pine to-fir',
    glyph: '<content/>',
    featured: false,
    category: 'AI & Automation',
    timeline: '10 days',
    role: 'Automation Developer',
    stack: ['n8n', 'LLM APIs', 'Airtable', 'Buffer API'],
    overview:
      'Writing one strong article is hard; rewriting it for four platforms every week is pure grind. This engine takes a single long-form piece and produces platform-native derivatives — LinkedIn posts, X threads, a newsletter section — each drafted by AI, queued for human review, and scheduled automatically.',
    challenge:
      'Content output was limited by repurposing time, not ideas. The same material sat unused on platforms where the audience actually was.',
    challengePoints: [
      'Manual rewriting for every platform',
      'Inconsistent posting cadence',
      'Editorial voice drifting between formats',
    ],
    solution:
      'A published article triggers the engine: it extracts key claims, drafts platform-native variants with per-platform style rules, stores everything in Airtable for a quick human review, and schedules approved pieces. Voice is kept consistent with a shared style guide prompt.',
    solutionPoints: [
      'Claim extraction from long-form source content',
      'Per-platform drafting with a shared voice guide',
      'Human-in-the-loop review queue and auto-scheduling',
    ],
    screenshots: [
      { title: 'n8n / content flow', caption: 'From article URL to scheduled platform posts.' },
    ],
    flow: [
      { label: 'Publish Article', detail: 'Source long-form piece' },
      { label: 'Extract Claims', detail: 'Key points and quotes pulled out' },
      { label: 'Draft Variants', detail: 'Platform-native drafts with voice guide' },
      { label: 'Review & Schedule', detail: 'Human approval, then auto-publish' },
    ],
    metrics: [
      { value: '10 days', label: 'Build time' },
      { value: '4', label: 'Platforms covered' },
      { value: 'Human approval', label: 'Nothing publishes without review' },
    ],
  },
  {
    slug: 'personal-knowledge-agent',
    title: 'Personal Knowledge Agent',
    subtitle: 'MCP & Knowledge',
    description:
      'A personal AI agent connected to my notes, reading lists and projects through MCP: ask anything and get answers grounded in my own knowledge base.',
    tags: ['MCP', 'Knowledge Base', 'Personal AI', 'RAG'],
    coverGradient: 'from-bronze via-brass to-night',
    glyph: '<agent/>',
    featured: false,
    category: 'Tools & Productivity',
    timeline: '3 weeks',
    role: 'Solo Developer',
    stack: ['TypeScript', 'MCP', 'SQLite', 'LLM APIs'],
    overview:
      'My notes, highlights and project docs were scattered across apps. This agent connects them all through MCP tools — search notes, fetch highlights, list project decisions — so a single question returns a grounded answer with sources instead of another frantic keyword hunt.',
    challenge:
      'Knowledge I had already captured was effectively lost: spread across tools, unsearchable as a whole, and disconnected from the moment I needed it.',
    challengePoints: [
      'Knowledge fragmented across multiple apps',
      'No unified, searchable view of my own material',
    ],
    solution:
      'I built a local index over my notes and documents, exposed typed MCP tools over it (search, fetch, summarize), and wired the agent into my daily workflow. Answers cite the exact note or document they came from.',
    solutionPoints: [
      'Local-first index across notes and documents',
      'Typed MCP tools: search, fetch, summarize',
      'Every answer cites its source material',
    ],
    screenshots: [
      { title: 'agent / chat', caption: 'Grounded Q&A over the personal knowledge base with citations.' },
    ],
    flow: [
      { label: 'Sources', detail: 'Notes, highlights, project docs' },
      { label: 'MCP Tools', detail: 'Typed search, fetch and summarize actions' },
      { label: 'Agent', detail: 'Grounded answers with citations' },
    ],
    metrics: [
      { value: '1', label: 'Place for all my knowledge' },
      { value: '100%', label: 'Answers with sources' },
    ],
  },
  {
    slug: 'portfolio-cms',
    title: 'Portfolio CMS',
    subtitle: 'Product & Content',
    description:
      'A lightweight content engine behind this portfolio: projects, posts and pages managed as structured data with an editorial workflow.',
    tags: ['Next.js', 'Content Engine', 'TypeScript'],
    coverGradient: 'from-pine via-fir to-night',
    glyph: '<cms/>',
    featured: false,
    category: 'Web Apps',
    timeline: '2 weeks',
    role: 'Developer',
    stack: ['Next.js', 'TypeScript', 'Tailwind CSS', 'MDX'],
    overview:
      'A content engine that keeps this portfolio maintainable: projects, blog posts and service pages live as strongly-typed structured content, rendered by a shared component system with consistent design tokens.',
    challenge:
      'Hardcoding every page makes a portfolio rot: inconsistent layouts, duplicated styles, and painful content updates.',
    challengePoints: [
      'Duplicated layout and styling per page',
      'Content updates requiring code changes',
    ],
    solution:
      'I modeled every content type as typed data and built reusable view templates over it. Adding a project or post is a data change, not a code change — and every page inherits the same editorial design system.',
    solutionPoints: [
      'Typed content models for every page type',
      'Reusable view templates with shared tokens',
      'Content updates without touching components',
    ],
    screenshots: [
      { title: 'cms / editor', caption: 'Structured content model rendered through shared templates.' },
    ],
    flow: [
      { label: 'Typed Content', detail: 'Projects, posts, services as data' },
      { label: 'Templates', detail: 'Shared view components' },
      { label: 'Render', detail: 'Consistent editorial design system' },
    ],
    metrics: [
      { value: '1', label: 'Design system across all pages' },
      { value: '0', label: 'Code changes for new content' },
    ],
  },
  {
    slug: 'agentic-research-assistant',
    title: 'Agentic Research Assistant',
    subtitle: 'AI & Automation',
    description:
      'An agent that researches a topic end to end, searching sources, extracting findings with citations, and producing a structured brief.',
    tags: ['RAG', 'Agents', 'Research', 'Citations'],
    coverGradient: 'from-brass via-bronze to-ink',
    glyph: '<research/>',
    featured: false,
    category: 'AI & Automation',
    timeline: '3 weeks',
    role: 'Solo Developer',
    stack: ['Python', 'LLM APIs', 'RAG', 'Vector DB'],
    overview:
      'Manual research means tab sprawl, lost sources and untraceable claims. This agent takes a research question, plans a search strategy, pulls and reads sources, extracts findings with citations, and assembles a structured brief you can actually trust.',
    challenge:
      'LLMs answer confidently without sources. For research, unverifiable output is worse than none — every claim needs a traceable origin.',
    challengePoints: [
      'Untraceable claims in generated summaries',
      'Manual source gathering across dozens of tabs',
    ],
    solution:
      'The agent decomposes the question into sub-queries, retrieves sources into a vector store, extracts findings with per-claim citations, and synthesizes a brief with a source appendix. Contradicting sources are surfaced rather than averaged away.',
    solutionPoints: [
      'Question decomposition into a search plan',
      'Per-claim citations from a vector-store retrieval layer',
      'Source appendix with contradictions flagged',
    ],
    screenshots: [
      { title: 'assistant / brief', caption: 'Structured research brief with citation appendix.' },
    ],
    flow: [
      { label: 'Question', detail: 'Research goal decomposed into sub-queries' },
      { label: 'Retrieve', detail: 'Sources pulled into a vector store' },
      { label: 'Extract', detail: 'Findings with per-claim citations' },
      { label: 'Brief', detail: 'Synthesis with source appendix' },
    ],
    metrics: [
      { value: '3 wks', label: 'Build time' },
      { value: '100%', label: 'Claims with citations' },
    ],
  },
  {
    slug: 'booking-billing-portal',
    title: 'Booking & Billing Portal',
    subtitle: 'Web Application',
    description:
      'A service-business portal for appointments and payments: real-time booking, automated invoices and a clean admin view of the whole pipeline.',
    tags: ['Web App', 'Payments', 'Scheduling', 'Full-Stack'],
    coverGradient: 'from-fir via-ink to-night',
    glyph: '<booking/>',
    featured: false,
    category: 'Web Apps',
    timeline: '5 weeks',
    role: 'Full-Stack Developer',
    stack: ['Next.js', 'PostgreSQL', 'Stripe', 'Prisma'],
    overview:
      'A scheduling and billing portal for a service business: clients book real-time availability, confirmations and invoices go out automatically, and the owner sees the entire pipeline — booked, paid, outstanding — in one clean dashboard.',
    challenge:
      'Bookings lived in a WhatsApp thread and billing in spreadsheets. Double-bookings, forgotten invoices and manual reminders were routine.',
    challengePoints: [
      'Double-bookings from manual scheduling',
      'Invoices forgotten or sent late',
      'No single view of the revenue pipeline',
    ],
    solution:
      'I built the portal around a single source of truth: a real-time availability engine prevents conflicts, payment integration issues invoices on confirmation, and automated reminders cut no-shows. The admin dashboard shows bookings, payments and outstanding balances at a glance.',
    solutionPoints: [
      'Real-time availability engine with conflict prevention',
      'Automated invoicing on booking confirmation',
      'Admin dashboard for the full booking-to-payment pipeline',
    ],
    screenshots: [
      { title: 'portal / calendar', caption: 'Real-time booking calendar with availability rules.' },
      { title: 'portal / invoices', caption: 'Billing dashboard with statuses and outstanding totals.' },
    ],
    flow: [
      { label: 'Book', detail: 'Client picks real-time availability' },
      { label: 'Confirm', detail: 'Automated confirmation and invoice' },
      { label: 'Pay', detail: 'Payment captured online' },
      { label: 'Track', detail: 'Admin pipeline dashboard' },
    ],
    metrics: [
      { value: '5 wks', label: 'Build time' },
      { value: 'Real-time', label: 'Availability engine prevents conflicts' },
      { value: 'Automatic', label: 'Invoice issued on booking confirmation' },
    ],
  },
  {
    slug: 'client-portal-suite',
    title: 'Client Portal Suite',
    subtitle: 'Product & Collaboration',
    description:
      'A branded space where my clients track projects, approve deliverables, settle invoices and reach me directly, replacing scattered email threads.',
    tags: ['Web App', 'Client Experience', 'Full-Stack'],
    coverGradient: 'from-night via-bronze to-brass',
    glyph: '<portal/>',
    featured: false,
    category: 'Web Apps',
    timeline: '4 weeks',
    role: 'Product Developer',
    stack: ['Next.js', 'PostgreSQL', 'Auth', 'File Storage'],
    overview:
      'Freelance projects live or die by communication. The Client Portal Suite gives every client a dedicated, branded space: project progress, deliverables with approval states, invoices and payment status, and a direct support channel — all in one login.',
    challenge:
      'Project status, files, feedback and invoices were scattered across email and chat threads. Clients always had to ask where things stood.',
    challengePoints: [
      'Status updates buried in email threads',
      'Deliverable approvals with no clear state',
      'Invoice tracking done manually per client',
    ],
    solution:
      'I built a portal with per-client workspaces: projects with live progress, a deliverables table with review and approval states, comment threads attached to files, invoices with payment status, and a support inbox.',
    solutionPoints: [
      'Per-client workspace with live project progress',
      'Deliverable review and approval workflow',
      'Invoices and a direct support channel in the same place',
    ],
    screenshots: [
      { title: 'portal / dashboard', caption: 'Client dashboard with project tiles and pending approvals.' },
      { title: 'portal / deliverables', caption: 'Deliverables table with review and approval states.' },
    ],
    flow: [
      { label: 'Login', detail: 'Per-client branded workspace' },
      { label: 'Track', detail: 'Projects, files and approvals' },
      { label: 'Settle', detail: 'Invoices with payment status' },
      { label: 'Talk', detail: 'Direct support thread' },
    ],
    metrics: [
      { value: '4 wks', label: 'Build time' },
      { value: 'One login', label: 'Projects, files, invoices and support' },
    ],
  },
  {
    slug: 'cosmeta', title: 'Cosmeta: Incarnate', subtitle: 'E-novel Platform',
    description: 'A Flask e-novel platform for reading chapters, tracking progress and managing content, with Discord-based role access.',
    tags: ['Flask', 'Discord OAuth', 'Publishing'], coverGradient: 'from-fir via-pine to-ink', glyph: '<cosmeta/>',
    featured: false, category: 'Web Apps', timeline: 'May 2025 – Sep 2025', role: 'Developer',
    stack: ['Python', 'Flask', 'PostgreSQL', 'SQLAlchemy', 'Vercel'],
    overview: 'A reading and publishing platform with separate experiences for readers, supporters, authors and admins.',
    challenge: '', challengePoints: [], solution: '', solutionPoints: ['Discord OAuth2 login with role-based access', 'Chapter creation, ordering and reading progress', 'Comments, RSS feed and Discord notifications'],
    screenshots: [], flow: [], metrics: [],
    codeUrl: 'https://github.com/KunalGupta25/cosmeta',
  },
  {
    slug: 'alingo', title: 'Alingo', subtitle: 'Ride Pooling App',
    description: 'A mobile app for pooling rides over short distances, built with React Native and Django.',
    tags: ['Mobile', 'React Native', 'Django'], coverGradient: 'from-fir via-pine to-ink', glyph: '<alingo/>',
    featured: false, category: 'Web Apps', timeline: 'University project', role: 'Developer',
    stack: ['React Native', 'Django', 'Figma'],
    overview: 'A team project associated with Parul University: a mobile application for short-distance ride pooling.',
    challenge: '', challengePoints: [], solution: '', solutionPoints: ['React Native mobile client', 'Django backend'],
    screenshots: [], flow: [], metrics: [],
  },
  {
    slug: 'mal-agent', title: 'MAL Agent', subtitle: 'AI Chatbot',
    description: 'A Streamlit assistant that manages your MyAnimeList list and recommends anime through chat.',
    tags: ['AI Agent', 'Smolagents', 'OAuth'], coverGradient: 'from-fir via-pine to-ink', glyph: '<mal/>',
    featured: false, category: 'AI & Automation', timeline: '2025', role: 'Developer',
    stack: ['Python', 'Streamlit', 'Smolagents', 'Docker'],
    overview: 'A chat interface over your MyAnimeList account: view and edit your list, get recommendations and search the web for details.',
    challenge: '', challengePoints: [], solution: '', solutionPoints: ['OAuth2 login with MyAnimeList', 'List management and recommendations in chat', 'Runs locally or in Docker'],
    screenshots: [], flow: [], metrics: [],
    codeUrl: 'https://github.com/KunalGupta25/MAL-Agent',
  },
  {
    slug: 'bytefolio', title: 'ByteFolio', subtitle: 'Portfolio CMS',
    description: 'A Next.js portfolio with an admin dashboard for editing its content without touching code.',
    tags: ['Next.js', 'Firebase', 'CMS'], coverGradient: 'from-fir via-pine to-ink', glyph: '<bytefolio/>',
    featured: false, category: 'Web Apps', timeline: '2025', role: 'Developer',
    stack: ['Next.js', 'TypeScript', 'Firebase', 'Tailwind CSS'],
    overview: 'My earlier developer portfolio, built so that skills, education, projects and certifications are managed from an admin dashboard.',
    challenge: '', challengePoints: [], solution: '', solutionPoints: ['Admin dashboard for all content', 'Contact form with email delivery', 'Light and dark themes'],
    screenshots: [], flow: [], metrics: [],
    codeUrl: 'https://github.com/KunalGupta25/Bytefolio',
  },
]
