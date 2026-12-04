# Task 4 — Portfolio Phase 3 (Contact, Start Project Wizard, Book Consultation, Privacy, Terms)

## Status: COMPLETE

## Files Created
- `src/components/views/ContactView.tsx` — hero "Let's Work Together — Have a project, idea, or question?" (italic serif accent). Left: Send a Message form with react-hook-form + zod schema (name min 2, email, projectType enum, message 20–1200 chars); live 0/1200 counter via Controller on the message field; simulated async send (700 ms) -> sonner toast "Message sent — I'll reply within 24 hours" + reset. Right column: Other Ways to Reach Me (Email/LinkedIn/GitHub/X-Twitter link cards, external links target=_blank rel=noreferrer) and Response Expectations card (24h inquiries, internships & full-time from 2027, teams/white-label). Bottom: Discovery & Alignment -> Build & Collaborate -> Deliver & Support numbered step cards. IdeaBanner. Grid stacks to 1 col on mobile.
- `src/components/views/StartProjectView.tsx` — "Start Your Project — Let's build something great together." 5-step wizard with dual stepper (desktop numbered circles + connectors with checkmarks for completed steps, clickable to go back; mobile "Step X of 5" + Progress bar). Step 1: selectable type cards (Website / Web Application / AI Solution / Other, role="radio" aria-checked), project title input ("e.g. Company website for my business"), idea textarea 0/1200, footer Save & Continue Later (ghost; saves + toast) and Continue to Goals & Scope (primary, gated on type). Step 2: primary goal select, target audience, key features 0/800, must-have vs nice-to-have notes. Step 3: budget range select (gated), tech preferences, existing assets. Step 4: desired start/deadline date inputs (dark color-scheme fix), budget band chips (toggle, 44px targets), notes. Step 5: Review as 4 definition-list cards with Edit buttons jumping back to steps. Submit -> success card ("Brief received — I'll get back within 24 hours") + CTA Book a Consultation + toast; localStorage draft cleared on submit. Draft persisted to localStorage key `kunal-project-brief` (loaded via deferred setTimeout to avoid SSR hydration mismatch and the set-state-in-effect lint rule); per-step validation gating with attempted-error messages.
- `src/components/views/BookConsultationView.tsx` — "Book a Consultation — Let's discuss your idea, goals, or challenges." Benefits row (Get Expert Advice / Clear Next Steps / No Obligation). Call Type RadioGroup cards with duration chips (Project Discussion 30 min, Technical Consultation 45 min, Career & Mentorship 30 min). Date & Time: custom mini month calendar (Sunday-first grid, 6 weeks, prev/next month nav that cannot go before the current month, past days disabled, aria-pressed + aria-label per day) + time slot chips (11:00 AM / 2:00 PM / 4:00 PM / 6:00 PM IST, disabled until a date is picked). Pre-Call Notes textarea 0/500. Book Consultation primary button gated on type+date+time with live summary line -> confirmation state card (booking summary dl: call type, date, time, notes) + toast, plus Start Your Project CTA and Book Another Call reset. IdeaBanner.
- `src/components/site/LegalPage.tsx` — shared legal layout: hero (eyebrow "Legal", Playfair title, "Last updated: Jan 16, 2025" with CalendarDays), sticky "On this page" side nav on desktop (lg:sticky top-24) that becomes an inline chip list on mobile, IntersectionObserver scroll-spy highlighting active section, smooth scrollIntoView navigation (no hash anchors — hash routing would break), editorial sections (paragraphs + bullet lists). All buttons keyboard accessible with focus-visible rings.
- `src/components/views/PrivacyView.tsx` — Privacy Policy with real copy: Overview ("Privacy matters..."), Information I Collect (contact details, project details/messages, form info e.g. date/time/notes, technical data), How I Use Information, Data Sharing (no selling/renting/trading), Your Rights (access/correction/deletion/withdrawal), Contact (kunal@kunalgupta25.me).
- `src/components/views/TermsView.tsx` — Terms of Service with real copy: Acceptance of Terms, Use of the Site (lawful purposes, don't violate laws, no unauthorized access, don't interfere with performance), Services, Intellectual Property, Limitation of Liability, Changes to Terms, Contact.

## Files Modified
- `src/components/views/index.tsx` — RouteSwitch now handles `contact`, `start-project`, `book-consultation`, `privacy`, `terms`; those roots no longer hit PlaceholderView. Doc comment updated.

## Deviations (minor)
- Contact form send is simulated client-side (700 ms delay + toast); production would post to a mail/CRM endpoint (spec allows client-state-only, no DB).
- Wizard gating beyond step 1: step 2 requires primary goal, step 3 budget range, step 4 budget band (spec only explicitly gated step 1; "step validation gating" interpreted per-step on key fields).
- Book-consultation calendar defaults to the current month (spec mockup said "January 2025"); past days disabled, month nav capped at today onward.
- Message field uses Controller instead of `watch()` for the 0/1200 counter because the React Compiler eslint rule (react-hooks/incompatible-library) warns on RHF `watch()`; now 0 warnings.

## Not touched
- Navbar/Footer/HomeView/AboutView/RecruitersView, Phase 1 design tokens, globals.css, layout.tsx, page.tsx, content files, Phase 2 views. `#/portal` and `#/admin` remain placeholders (Phase 4 scope).

## Verification
- `bun run lint`: clean (0 errors, 0 warnings).
- `bunx tsc --noEmit`: clean for all src/ files (only pre-existing out-of-scope errors in examples/skills).
- dev.log: `GET / 200`, compiles clean, no runtime errors from Phase 3 code (earlier transient Navbar useState error matches the one already documented as resolved in the Phase 2 record).
- No emoji, no indigo/blue; primary terracotta/violet tokens reused throughout.

## Notes for Later Phases
- Start-project wizard state shape is `{ projectType, title, idea, goal, audience, features, scopeNotes, budgetRange, techPrefs, assets, startDate, deadline, budgetBand, notes, step }` under localStorage key `kunal-project-brief` — Admin/Portal phases can reuse this shape if leads become real.
- LegalPage (`src/components/site/LegalPage.tsx`) is generic and reusable if any future view needs sticky-TOC editorial layout.
