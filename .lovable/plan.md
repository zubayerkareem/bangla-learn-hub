# Phase 1 — Foundation: Design System, i18n, Cloud, Route Skeleton

Scope: stand up the chassis for every later phase. No business logic, no real data — just tokens, fonts, language switching, backend wiring, and empty routes for all 60+ pages so navigation/links typecheck from day one.

This phase adapts the PRD (originally written for React Router + Vite) to **TanStack Start**, which is what this template uses. All later phases will follow the same adapted conventions.

---

## What you'll see when Phase 1 is done

- Homepage renders a placeholder hero with the monochrome theme and Bengali fonts loaded.
- Top navbar with logo, nav links, BN/EN language toggle, and Login/Signup buttons (no auth yet).
- Footer with 4 columns.
- Clicking any nav link or visiting any dashboard/instructor/moderator/admin URL lands on a styled "Coming in Phase X" placeholder — no 404s, no broken links.
- Toggling BN ↔ EN switches all UI chrome (navbar, footer, buttons) instantly.
- Lovable Cloud (managed Supabase) is enabled and the client is wired up, ready for schema work in Phase 2.

---

## Deliverables

### 1. Monochrome design system
- Overwrite `src/styles.css` color tokens with strict black/white/greys (no chroma) in `oklch` form, matching PRD §3.1 (background, foreground, muted, border, primary, secondary, destructive, ring).
- Both `:root` (light) and `.dark` defined; `.dark` simply inverts (white text on black).
- Border radius defaults: cards `rounded-2xl`, buttons `rounded-xl`, avatars `rounded-full`.
- Replace shadows with 1px borders globally.

### 2. Typography
- Load **Hind Siliguri** (body) + **Anek Bangla** (display) + **Inter** (EN fallback) via Google Fonts `<link>` injected in `__root.tsx` head.
- Tailwind font family utilities: `font-body` (Hind Siliguri), `font-display` (Anek Bangla), `font-sans` (Inter).
- Default `<body>` uses Hind Siliguri; `<h1..h6>` use Anek Bangla.

### 3. i18n (react-i18next)
- Install `react-i18next` + `i18next` + `i18next-browser-languagedetector`.
- Config at `src/i18n/index.ts`, default language `bn`, fallback `bn`.
- Two locale files: `src/i18n/locales/bn.json`, `src/i18n/locales/en.json` — seeded with chrome strings (nav, footer, common buttons).
- `LanguageToggle` component in navbar (BN ⇄ EN), persists choice to `localStorage`.
- Bengali numeral helper `src/lib/bn-number.ts` (`toBnNumber(n)`) for use later.

### 4. Lovable Cloud (Supabase)
- Enable Lovable Cloud — provisions Supabase, injects `VITE_SUPABASE_*` and server-side `SUPABASE_*` env vars, generates `src/integrations/supabase/client.ts`, `client.server.ts`, `auth-middleware.ts`, `auth-attacher.ts`.
- Verify `attachSupabaseAuth` is registered in `src/start.ts` `functionMiddleware`.
- No tables / RLS / storage yet — that's Phase 2.

### 5. Route skeleton (TanStack file-based)
All PRD routes created as placeholder route files under `src/routes/` using flat dot-separated naming so every `<Link>` typechecks:

```text
/                              index.tsx                (real placeholder hero)
/courses, /courses/$slug
/blog, /blog/$slug
/about, /contact, /terms, /privacy, /refund
/auth/login, /auth/signup, /auth/forgot-password, /auth/callback

/_authenticated.tsx             (pathless layout, gate stub — full guard in Phase 2)
/_authenticated/dashboard/*     (overview, courses, assignments, live-classes,
                                 certificates, discussions, profile, orders,
                                 course player, lesson view)
/_authenticated/instructor/*    (dashboard, courses CRUD, students, grading,
                                 discussions, live-classes)
/_authenticated/moderator/*     (dashboard, courses queue, blog, comments,
                                 discussions, support, analytics)
/_authenticated/admin/*         (overview, users, courses, categories, blog,
                                 comments, support, orders, coupons, refunds,
                                 pages, homepage, testimonials, stats, usps,
                                 announcements, settings/{general,payments,
                                 email,pixels,integrations}, analytics)
```

Each placeholder route renders a centered card: section name + "Phase X — coming soon" badge so progress is visually obvious as we build.

### 6. Shared layout
- `Navbar` (sticky, white bg, black text, 1px bottom border, language toggle, auth buttons placeholder).
- `Footer` (4-column layout per PRD §6.12).
- Mounted in `__root.tsx` around `<Outlet />` for public routes; dashboard/instructor/moderator/admin layouts will own their own chrome in later phases (stubbed empty in Phase 1).

### 7. Reusable UI primitives
The template already ships shadcn/ui (Button, Card, Input, Textarea, Select, Badge, Avatar, Skeleton, Sonner, etc.). Phase 1 just confirms they pick up the monochrome tokens correctly — no new components built here.

### 8. Packages to install
`react-i18next`, `i18next`, `i18next-browser-languagedetector`, `zustand`, `embla-carousel-react`, `framer-motion`. Already present: `@tanstack/react-router`, `@tanstack/react-query`, `react-hook-form`, `zod`, `lucide-react`, `sonner`, shadcn/ui, Tailwind v4.

Deferred to the phase that needs them: `react-pdf` (Phase 9), `@dnd-kit/*` (Phase 11), Tiptap (Phase 12), `recharts` (Phase 15), `jspdf` (Phase 10).

---

## Technical notes (PRD → TanStack Start adaptations)

These apply to every future phase, not just Phase 1:

- **Routing**: file-based under `src/routes/`, NOT React Router DOM. `<Link>` and `useNavigate` come from `@tanstack/react-router`.
- **Auth guards**: protected routes live under a pathless `_authenticated` layout with `beforeLoad` redirect; admin/instructor/moderator further gated via role check in `beforeLoad` reading from router context. No client-only `useAuth` HOC.
- **Server logic**: PRD's "Edge Functions" (`signed-pdf-url`, `signed-video-url`, `issue-certificate`, etc.) become `createServerFn` in `src/lib/*.functions.ts`, gated by `requireSupabaseAuth` middleware. Only true webhooks (`uddoktapay-webhook`) become server routes under `src/routes/api/public/`.
- **Head/SEO**: each route's `head()` option provides `<title>`/meta — no `react-helmet`.
- **Data fetching**: `createServerFn` + `queryOptions` + `ensureQueryData` in loader + `useSuspenseQuery` in component. No `useEffect + fetch`.
- **Secrets**: uddoktapay keys, SMTP creds, etc. live in `site_settings` table (admin-editable) and are read only inside server functions — never bundled to client.
- **SSR safety**: i18n init must be safe under SSR; we initialise language from `localStorage` only inside an effect, default `bn` on first server render.

---

## Out of scope for Phase 1
Supabase tables, RLS, storage buckets, auth flows, real content, payments, course player, dashboards, admin CRUD. Each has its own phase.

## Acceptance checklist
- [ ] Homepage loads with monochrome theme + Bengali fonts.
- [ ] BN ⇄ EN toggle works on navbar/footer copy.
- [ ] Every PRD route URL resolves to a styled placeholder (no 404).
- [ ] All `<Link to="...">` typecheck.
- [ ] Lovable Cloud enabled, Supabase client importable.
- [ ] No console errors, no SSR crashes.
