# Task 3 — Portfolio Phase 2 (Projects, Services, Automation Lab, AI Lab, Blog)

## Status: COMPLETE

## Files Created — Content (`src/content/`)
- `projects.ts` — 12 projects as `ProjectDetail[]`: the 4 flagships (spread from `site.ts` base data, extended with full case-study detail) + 8 new (Invoice Processing Automation, AI Lead Qualification, Content Repurposing Engine, Personal Knowledge Agent, Portfolio CMS, Agentic Research Assistant, Booking & Billing Portal, Client Portal Suite). Each has slug, title, subtitle, category (`AI & Automation` | `Web Apps` | `Tools & Productivity`), timeline, role, stack, overview, challenge + challengePoints, solution + solutionPoints, screenshots, flow (architecture chips), metrics, gradient, glyph. Plexi AI Study Hub has the full spec detail (6 weeks, Full-Stack Developer, Next.js/Python/FastAPI/PostgreSQL/Docker; Documents -> RAG retrieval with citations -> MCP tools -> LLM). Exports `getProjectBySlug`, `getCategoryCounts` (counts computed from data, not hardcoded).
- `services-detail.ts` — `serviceDetails[]` for the 3 services from `site.ts` (What It Is paragraphs, Who It Is For 5 audience cards, Deliverables checklist, 4 process steps) + `getServiceBySlug`.
- `automations.ts` — 3 case studies (ai-lead-qualification, invoice-processing, content-repurposing) with metrics (+38% qualified leads, -15 hrs/week, <5 min response etc.), workflow steps, Inputs/Outputs, benefits, tools; plus `automationStats` (4 stat cards) and `automationHowItWorks` (4 steps). Exports `getAutomationBySlug`.
- `blog.ts` — 6 posts. Flagship `ai-automation-workflow-freelance-business` (AI & ML, Jan 16 2025, 12 min, 6.2k views, editorsPick): Overview, What-you'll-learn checklist (6), "The Workflow at a Glance" steps (Capture the Lead -> Parse with AI -> Generate a Proposal -> Draft & Send -> Track Replies), 8 body sections, Lessons Learned (6). Others (Personal Knowledge Agent MCP [Dec 26 2024, 12 min], From Idea to Prototype, Lessons from Side Projects, Automations for Real Businesses, Full-Stack Developer Roadmap) with 3-4-section bodies + lessons. `blogCategories` holds display-only counts (AI & ML 28, Development 19, Product 12, Experiments 14, Career 9).

## Files Created — Components
- `src/components/site/BrowserPanel.tsx` — CSS browser-chrome frame (dots + lock + address bar) with `MockSkeleton` and `MockChat` content presets for screenshot panels.
- `src/components/site/Breadcrumbs.tsx` — breadcrumb trail (Home icon + links; last item `aria-current`).

## Files Created — Views (`src/components/views/`)
- `ProjectsView.tsx` — hero "Real Projects. Real Impact." + italic serif subhead, filter chips (All Projects / AI & Automation / Web Apps / Tools & Productivity) with computed counts, search input (filters title/description/tags/stack), responsive 3-col grid of 12 gradient-cover cards, empty state with reset.
- `ProjectDetailView.tsx` — breadcrumbs, hero + italic subtitle, CTAs (Discuss a Similar Project primary; View Live/View Code rendered when urls exist), meta row (Category/Timeline/Role/Tech Stack), Overview / Challenge (with points) / Solution (numbered points), Screenshots via BrowserPanel (MockChat on first panel for AI projects), Architecture Highlights as numbered flow cards with arrows, outcome metric cards, back link + similar-project CTA card, IdeaBanner. Graceful not-found state.
- `ServicesView.tsx` — hero "Services I Offer — Build, Automate, and Scale Your Work.", 3 service cards -> detail, principles row (Practical & Outcome-Driven, End-to-End Execution, Flexible & Collaborative), dual-CTA panel, IdeaBanner.
- `ServiceDetailView.tsx` — breadcrumbs, hero, What It Is, Who It Is For (5 audience cards), Deliverables checklist card, 4 process steps, CTAs Start Your Project + Book a Consultation, IdeaBanner. Not-found state.
- `AutomationLabView.tsx` — hero "Business Workflows with n8n, Zapier & AI", 4 stat cards, How It Works 4-step flow with connecting arrows, Powered By chips (n8n, Zapier, AI Workflows), Featured case studies with metric badges, IdeaBanner.
- `AutomationDetailView.tsx` — breadcrumbs, hero + tool chips, metrics row, The Workflow at a Glance (4-step flow diagram with arrows), Inputs/Outputs two-column cards, benefits checklist, CTAs Implement This Workflow + Discuss Your Use Case, IdeaBanner. Not-found state.
- `AILabView.tsx` — hero "Experiments, Tools & Research.", Build/Experiment/Open/Learn chips, 4 section cards (Hands-on AI, MCP Tools, Working Demos, Research Projects), Featured Experiments grid (Agentic Research Assistant -> #/projects/agentic-research-assistant, Personal Knowledge Agent -> #/projects/personal-knowledge-agent, AI Coding Companion -> #/blog/idea-to-prototype-ai-workflows), IdeaBanner.
- `BlogView.tsx` — hero "Ideas, Learnings & Builds.", category chips with display counts, Editor's Picks row (2 large cards with badges), post grid (category chip, date, read time; views on flagship), IdeaBanner.
- `BlogDetailView.tsx` — breadcrumbs, category/featured chips, meta row (date, read time, views), author row (KG avatar, Kunal Gupta · AI & Full-Stack Developer · category), Overview, Table of Contents card (scrollIntoView buttons — deliberately NOT hash anchors, to avoid breaking hash routing), What you'll learn checklist, flagship "The Workflow at a Glance" step list, full body sections (anchored ids), Lessons Learned card, IdeaBanner. Not-found state.

## Files Modified
- `src/components/views/index.tsx` — RouteSwitch now handles `projects`, `projects/[slug]`, `services`, `services/[slug]`, `automation-lab`, `automation-lab/[slug]`, `ai-lab`, `blog`, `blog/[slug]`; placeholder remains for everything else. PlaceholderView still used (contact/start-project/portal/admin etc. remain for later phases).

## Not touched
- `src/content/site.ts` (Phase 1 flagship base data reused via import), Navbar/Footer/Home/About/Recruiters, globals.css, page.tsx, layout.tsx. Phases 3/4 scope untouched.

## Notes for Later Phases
- `site.ts` `projects` (4 flagships) still powers HomeView Selected Work; `projects.ts` `allProjects` is the canonical 12-project list for Projects/ProjectDetail.
- Blog TOC uses programmatic `scrollIntoView`, not `#id` hashes — hash anchors would break SPA routing.
- `#/portal` and `#/admin` links exist in Client Portal Suite project card (`liveUrl`) — Phase 3/4 must implement those routes.
- Category counts on Projects view are computed from data (AI & Automation 6 / Web Apps 4 / Tools & Productivity 2); spec's display counts (5/6/2) were inconsistent with 12 total — noted as deviation, computed counts stay truthful if projects are added.

## Verification
- `bun run lint`: clean (0 errors, 0 warnings).
- `bunx tsc --noEmit`: clean for all `src/` files (only pre-existing errors in `examples/` and `skills/`, outside app scope).
- dev.log: `GET / 200`, compiles clean; earlier Navbar useState error was transient (already resolved). No emoji, no indigo/blue; emerald/violet used only for status accents per Phase 1 convention.
