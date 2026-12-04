# Task 2 — Portfolio Phase 1 (Design System, SPA Shell, Home/About/Recruiters)

## Status: COMPLETE

## Files Created
- `src/components/providers.tsx` — next-themes ThemeProvider (class, light default, enableSystem=false) + sonner Toaster
- `src/hooks/useHashRoute.ts` — hash-based SPA router hook (path, segments, navigate)
- `src/content/site.ts` — typed content: navLinks, services (3), projects (4 flagship), education, skills, certifications, values, contact, hero/ideaBanner copy
- `src/components/site/Reveal.tsx` — Reveal (fade-up, once) + Stagger/StaggerItem (60ms stagger)
- `src/components/site/Buttons.tsx` — ArrowButton (primary/secondary/ghost with arrow icon, optional cta-glow)
- `src/components/site/IdeaBanner.tsx` — end-of-page CTA banner (warm gradient light / violet glow dark)
- `src/components/site/Navbar.tsx` — sticky blur navbar, brand `</> kunalgupta25.me / LazyHuman`, 8 links + active state, theme toggle (CSS dark-variant icons, no hydration issue), CTA "Discuss Your Project", mobile Sheet menu
- `src/components/site/Footer.tsx` — brand, quick links, services links, contact email, "Built by a proud LazyHuman", copyright 2025; mt-auto sticky footer
- `src/components/views/HomeView.tsx` — editorial hero + CSS/SVG illustration panel, chips, 3 CTAs; services trio; Selected Work 4 project cards with gradient covers; IdeaBanner
- `src/components/views/AboutView.tsx` — hero + italic accent, My Story, education timeline, skills chips, certifications, 3 value cards, IdeaBanner
- `src/components/views/RecruitersView.tsx` — profile hero, View CV/Download CV (sonner toast), At a Glance, Skills, Education, 3 project mini cards linking #/projects/[slug], Certifications, IdeaBanner
- `src/components/views/PlaceholderView.tsx` — "coming in the next build phase" placeholder
- `src/components/views/index.tsx` — RouteSwitch: home/about/recruiters + default placeholder

## Files Modified
- `src/app/globals.css` — dual-theme tokens (Warm Editorial #F9F4F1/#B85C38 light; Dusk Purple #0F0B18/#7C5CE0 dark), all shadcn vars mapped, static brand colors in @theme (terracotta, rust, sand, cream, ink, night, violet, plum, lilac, cloud, amberglow), utilities: .font-display, .font-display-italic, .eyebrow, .card-hover, .shadow-warm/.shadow-dusk, .cta-glow, .glow-blob, .nice-scrollbar
- `src/app/layout.tsx` — Playfair Display (400-700 + italic, --font-playfair) + Inter (--font-inter) via next/font; metadata title/description per spec; Providers wrapper
- `src/app/page.tsx` — SPA shell: min-h-screen flex flex-col, Navbar, AnimatePresence fade on route change, RouteSwitch, Footer (mt-auto), scroll-to-top on route change

## Notes for Later Phases
- Add new views by extending the switch in `src/components/views/index.tsx`; placeholder view already covers all unknown routes.
- Hash routes: #/home, #/about, #/recruiters live; #/projects, #/services, #/ai-lab, #/blog, #/contact, #/start-project, #/book-consultation, #/privacy, #/terms etc. show placeholder.
- Tailwind brand color utilities available: bg-terracotta, text-primary, from-violet, bg-sand, etc. (from @theme block in globals.css).
- View CV / Download CV buttons currently fire sonner toast "CV download will be live on the production site".
- Theme toggle uses Sun/Moon with dark:hidden/dark:block so no mounted-state/hydration mismatch (react-hooks/set-state-in-effect lint rule forbids the setState-in-effect mounted pattern).

## Verification
- `bun run lint` passes (0 errors, 0 warnings).
- dev.log: GET / 200, compiles clean. No emoji, no indigo/blue in UI.
