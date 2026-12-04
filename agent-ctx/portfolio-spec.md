# kunalgupta25.me — Portfolio Master Spec (Single Source of Truth)

Derived from the user's 10 Figma mockup boards (PNGs in `/home/z/my-project/upload/portfolio*.png`). Copy has been refined to be sharper and results-focused.

## 0. CRITICAL BUILD CONSTRAINTS (read first)

- **The ONLY user-visible route is `src/app/page.tsx` (route `/`).** Do NOT create other routes in `src/app/`. The entire multi-page site is a client-side SPA inside `page.tsx` using **hash-based routing** (`#/home`, `#/about`, `#/projects`, `#/projects/plexi-ai-study-hub`, etc.) with `window.location.hash` + `hashchange` listener. Browser back/forward and deep links must work.
- Next.js 16 App Router + TypeScript. Tailwind CSS 4 + shadcn/ui (New York) components in `src/components/ui`. framer-motion for animation. next-themes for light/dark.
- Port 3000 dev server is auto-run; never `bun run build`; use `bun run lint`; check `/home/z/my-project/dev.log` (tail recent lines only).
- Sticky footer: root wrapper `min-h-screen flex flex-col`, footer `mt-auto`.
- NO indigo/blue colors. Palette below is terracotta (light) / violet (dark).
- No emoji anywhere in UI.
- Responsive: mobile (390px) and desktop (1440px) both polished. Touch targets >= 44px.
- All content is static data in `src/content/` (typed TS objects) — no DB needed except if a phase needs API; keep it simple, client state is fine.

## 1. Brand

- Site: **kunalgupta25.me** — logo is a small `</>` glyph mark + wordmark. Tagline persona: "LazyHuman" (builds automations because he's happily lazy about repetitive work — playful personal-brand hook, use subtly, e.g. footer "Built by a proud LazyHuman").
- Person: **Kunal Gupta — AI & Full-Stack Developer**. B.Tech in Computer Science and Engineering, National Institute of Technology (NIT), graduating 2027. Available for projects and roles.
- Positioning line: "I build websites, AI applications, and automations for businesses and teams."
- Hero refined headline (recruiter + client dual-track): "I turn ideas into working software — websites, AI products, and automations that save real hours every week."
- Dual-track: recruiters get View CV / Recruiter Profile / Download CV; clients get Discuss Your Project / Start Project / Book a Consultation.

## 2. Design System

### Light theme "Warm Editorial"
- background `#F9F4F1` (cream), surface/card `#FFFFFF`, sand `#F3E6D7`, primary terracotta `#B85C38`, rust `#9C4A2F`, ink `#2B1D17`, muted text `#7A6A5F`, border `#EADFD5`.
- Shadows: soft, warm-tinted (`rgba(43,29,23,0.06)`), cards rounded-xl, 1px border.

### Dark theme "Dusk Purple"
- background `#0F0B18` (night), card `#1E1533` / `#241A3D`, primary violet `#7C5CE0` (use violet/purple, NOT indigo/blue), lilac `#CBB7F5`, cloud text `#E6DFF8`, muted `#A79BC8`, border `#34284F`. Subtle glow on primary CTAs (`box-shadow: 0 0 24px rgba(124,92,224,0.35)`).

### Typography
- Headings & display: **Playfair Display** (Google font via next/font, variable `--font-serif`).
- Body/UI/nav: **Inter** (variable `--font-sans`).
- Type scale: hero 56/64 (mobile 36/44), h2 36/44, h3 24/32, body 16/26, small 13/18. Editorial italic serif accents for subtitle lines (like mockups' italic serif subheads).

### Components & spacing
- 8pt spacing scale; section padding `py-20` desktop / `py-12` mobile; max-width 1120px content, hero 1200px.
- Buttons: Primary (filled, arrow icon), Secondary (outline), Ghost. Radius full-ish (rounded-lg). Consistent across pages.
- Eyebrow labels: uppercase, letterspaced, small, terracotta/violet.
- Cards: hover lift (-4px) + shadow, image zoom on hover, tag chips.
- Motion: framer-motion — fade-up on scroll (once, 0.5s, 24px offset), stagger on grids (60ms), hover micro-interactions, smooth theme transition (`transition-colors` on root), page-view transition on hash change (AnimatePresence fade).
- Icons: lucide-react. Illustrated hero/avatar: use tasteful abstract/CSS illustration blocks with gradient + emoji-free glyphs; do NOT use external images. Build decorative visuals with CSS gradients/SVG.

## 3. Information Architecture (SPA views)

Nav: `kunalgupta25.me / LazyHuman` | Home, Projects, Services, AI Lab, Blog, About, For Recruiters, Contact + theme toggle + primary CTA "Discuss Your Project".
Footer: brand, quick links, services links, contact email, "Built by a proud LazyHuman", copyright.

Views (hash routes):
1. `#/home` — Hero (name, role, positioning, Graduating in 2027 chip + Available chip, CTAs: Discuss Your Project [primary], View CV, Recruiter Profile), services trio cards (Business Website Development / AI Automation / White-Label Development), Selected Work grid (4 projects), idea banner CTA ("Have an idea or a project in mind?").
2. `#/about` — About Me hero, My Story, Education timeline (NIT B.Tech 2023–2027; Senior Secondary XII), Skills chips (Python, JavaScript, TypeScript, React, Next.js, Node.js, Express, MongoDB, SQL, AI/LLMs, Automation), Certifications (Generative AI with LLMs, Full-Stack Web Development, Python for Data Analysis), My Values (Build for Impact, Keep It Simple, Keep Learning).
3. `#/recruiters` — Recruiter Profile: At a Glance table (Role, Education, Location: India, Availability: Internship – Full-time from 2027), Skills, Education, Selected Projects, Certifications, View CV + Download CV actions.
4. `#/projects` — "My Work — Real Projects. Real Impact." filter chips (All Projects (12), AI & Automation (5), Web Apps (6), Tools & Productivity (2)) with search; featured project cards. Cards: Anil Agro, Plexi AI Study Hub, NoteRootAI, AI Experiments + more (add 8 more realistic ones to fill 12: e.g. Invoice Processing Automation, AI Lead Qualification, Content Repurposing Engine, Personal Knowledge Agent, Portfolio CMS, Agentic Research Assistant, Booking & Billing Portal, Client Portal Suite).
5. `#/projects/[slug]` — Project case study template. Hero (title, subtitle, CTAs View Live / View Code / Discuss a Similar Project), meta row (Category, Timeline, Role, Tech Stack), Project Overview, The Challenge, The Solution, Screenshots placeholder panels, Architecture Highlights, outcomes/metrics. Data for at least the 4 flagship projects:
   - **Anil Agro** — Business website for a coconut & agro export business; clean, professional experience; SEO-ready; lead enquiries. Tags: Business Website.
   - **Plexi AI Study Hub** — AI study platform with RAG and MCP for grounded, personalized learning; conversational knowledge spaces, AI tutor; timeline 6 weeks; role Full-Stack Developer; stack Next.js, Python, FastAPI, PostgreSQL, Docker; architecture: Documents ingestion -> RAG (retrieval with citations) -> MCP tools -> LLM; challenges: grounded answers with citations, contextual retrieval, low-latency chat UX.
   - **NoteRootAI** — An office-first knowledge management app that captures, organizes and connects ideas with AI. Offline-first. Tags: Offline-first AI.
   - **AI Experiments** — A space for exploring, testing and prototyping AI ideas, tools and capabilities. Tags: Research / Experiments.
6. `#/services` — "Services I Offer — Build, Automate, and Scale Your Work." service cards linking to detail: Business Website Development (Modern, fast and reliable websites for your business or personal brand), AI Automation (Custom AI solutions to automate work, organize knowledge and improve productivity), White-Label Development (Reliable, production-ready web apps and AI solutions under your own brand). Plus principles row: Practical & Outcome-Driven, End-to-End Execution, Flexible & Collaborative ("Work with you, your team, or under your (white-)label").
7. `#/services/[slug]` — Service detail template: hero, What It Is, Who It Is For (Individuals, Business Owners, Teams, Professionals, Agencies), What You Get (Deliverables) checklist, process, CTA Start Your Project / Book a Consultation.
8. `#/automation-lab` — "Automation Lab — Business Workflows with n8n, Zapier & AI." Save 10–40 hrs/week; stat cards (Reduce Costs, Increase Revenue, Reliable & Scalable, Save 10–40 hrs/week); How It Works 4 steps (Understand Your Process -> Design the Automation -> Test & Refine -> Deploy & Scale); Powered By: n8n, Zapier, AI Workflows; Featured case studies: AI Lead Qualification (+38% qualified leads, -15 hrs/week), Invoice Processing (-90% manual work, faster TAT), Content Repurposing (3x content output, 4+ hrs/week saved).
9. `#/automation-lab/[slug]` — Workflow case study: AI Lead Qualification Automation — "Turn new leads into sales-ready opportunities — automatically." metrics (+38% qualified leads, -15 hrs/week, <5 min lead response time, higher conversion), The Workflow at a Glance (New Lead -> Enrich -> AI Qualification -> Route to Sales), Inputs/Outputs lists, Implement This Workflow CTA.
10. `#/ai-lab` — "AI Lab — Experiments, Tools & Research." chips Build/Experiment/Open/Learn; sections Hands-on AI, MCP Tools, Working Demos, Research Projects; Featured Experiments cards: Agentic Research Assistant (RAG), Personal Knowledge Agent (MCP, Knowledge), AI Coding Companion (Tools, VS Code, Agents).
11. `#/blog` — "Blog — Ideas, Learnings & Builds." categories All Posts, AI & ML (28), Development (19), Product (12), Experiments (14), Career (9); Editor's Picks featured: "Building a Personal Knowledge Agent with MCP" (AI & ML, Dec 26 2024, 12 min read), "From Idea to Prototype: How I Ship AI Project Workflows" (Development), "Lessons from Building and Shipping Side Projects" (Career).
12. `#/blog/[slug]` — Article template: breadcrumbs, category chips, title "Building an AI Automation Workflow for My Freelance Business" (read: 12 min, views 6.2k), author row Kunal Gupta · AI & Full-Stack Developer · AI & Automation, Overview, Table of Contents, "What you'll learn" checklist, The Workflow at a Glance steps (Capture the Lead -> Parse with AI -> Generate a Proposal -> Draft & Send -> Track Replies), Lessons Learned. Write full article body (~8 sections) for this flagship post; other posts get template + shorter bodies.
13. `#/contact` — "Let's Work Together — Have a project, idea, or question?" Send a Message form (Your Name, Email Address, Project Type select, Message, counter 0/1200, Send Message), Other Ways to Reach Me (Email, LinkedIn, GitHub, X/Twitter), Response Expectations (Project inquiries within 24 hours; Availability; Collaboration), Discovery & Alignment / Build & Collaborate / Deliver & Support mini steps.
14. `#/start-project` — "Start Your Project — Let's build something great together." 5-step wizard: 1 Project Basics (What are you looking to build? cards: Website/Business portfolio landing page, Web Application/Web platform SaaS web app, AI Solution/Automation agents or AI integrations, Other/Let's talk first; Project title; Tell me about your idea textarea 0/1200; Save & Continue Later; Continue to Goals & Scope), 2 Goals & Scope, 3 Requirements, 4 Timeline & Budget, 5 Review & Submit. Progress stepper, Persist answers in localStorage.
15. `#/book-consultation` — "Book a Consultation — Let's discuss your idea, goals, or challenges." Choose a Call Type (Project Discussion 30 min; Technical Consultation 45 min; Career & Mentorship 30 min), Select a Date & Time (mini calendar January 2025 grid + Available slots 11:00 AM / 2:00 PM / 4:00 PM / 6:00 PM IST), Add Pre-Call Notes (optional textarea 0/500), benefits row (Get Expert Advice, Clear Next Steps, No Obligation), Book Consultation button; confirmation state.
16. `#/privacy` — Privacy Policy (Last updated: Jan 16, 2025): Overview, Information I Collect, How I Use Information, Data Sharing, Your Rights, Contact. On-this-page side nav.
17. `#/terms` — Terms of Service (Last updated: Jan 16, 2025): Acceptance of Terms, Use of the Site, Services, Intellectual Property, Limitation of Liability, Changes to Terms, Contact.
18. `#/portal` — **Client Portal Suite** (login-gated demo): landing "A Dedicated Space for My Clients" (Project Collaboration, Deliverables & Approvals, Invoicing & Payments, Direct Support); login card (client@acme.co / password demo, New clients: Get in touch); demo login accepts any email/password -> dashboard. Sidebar: Dashboard, Projects, Files, Feedback, Invoices, Support + Back to Portfolio.
    - Dashboard: "Good afternoon, Acme Co." stat tiles (2 Active Projects, 3 Pending Approvals, 1 Open Invoice, 2 Unread Messages), Your Projects (Business Website Redesign In Progress 72%; AI Automation Dashboard Review 90%).
    - Projects: project workspace w/ Overview/Tasks/Files/Feedback/Approvals tabs, Project Progress 72%, timeline.
    - Files/Deliverables: table (Design HDI, Homepage Hero, Brand Assets, Homepage v1, Contact_Draft.docx) with type/size/status chips (Latest, For Review, Approved, In Review), Upload Files.
    - Feedback & Approvals: Feedback (18) / Approvals (12) tabs, request-review flow, comment rows.
    - Invoices: table (INV-0012 Business Website Redesign ₹1,50,000 Paid; INV-0011 Automation Dashboard ₹90,000 Paid; INV-0010 Project Discovery & Planning ₹50,000 Paid), Download All.
    - Support & Messages: chat-like thread (Website Go-Live: Next Steps, Domain & Hosting Setup, Additional Feature Request, General Support).
19. `#/admin` — **Admin Dashboard & CMS Suite** ("The Control Center for My Portfolio & Business"): Overview (stat cards 42 Total Leads, 18 Automations, 8 Active Projects, ₹1,24,000 Monthly Revenue + Leads Over Time line chart + Leads by Source donut via recharts), Leads/CRM table (name, company, service, value, status New/In Progress/Qualified/Won/Lost, Last Activity) + Add Lead, Projects/Content Management table (All (12) Published (10) Draft (2); category/featured/status/updated), Blog CMS Editor (Edit Blog Post: Title, Slug, Status Published, Schedule, Excerpt, Categories, Tags, body area), Automations Showcase Manager (All (8) Published (7) Draft (1); Lead-to-CRM Automation, Email Follow-up Agent, Invoice Generation — Published chips), Bookings, Quotes & Invoices (₹3,24,000 Pending, ₹2,62,000 Received, ₹62,000 Upcoming, ₹0 Overdue; invoice table), Site Settings nav. Desktop table layouts with mobile cards.

## 4. CTA hierarchy (stronger CTA refinement)
- PRIMARY (one per view): "Discuss Your Project" -> `#/start-project`.
- SECONDARY: View CV / Download CV (link to `#/recruiters` for demo), Recruiter Profile -> `#/recruiters`, View Projects, Book a Consultation -> `#/book-consultation`.
- All project/service cards link to their detail views; nav CTA mirrors primary. Every page ends with an idea-banner CTA.

## 5. Quality bar
- `bun run lint` passes; no console errors in dev.log; browser-verify each main view renders and navigates.
- Keep file sizes sane: split views into `src/components/views/*.tsx`, shared components `src/components/site/*`, data `src/content/*.ts`.
