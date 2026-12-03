# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Marketing and registration site for **Spirit X 2.0**, the inter-university sports-innovation innovation challenge  by the University of Moratuwa and MoraSpirit 360 (https://spiritx.moraspirit.com, deployed on Vercel).

This `live-site` branch is a **Vite + React 18 + TypeScript + Tailwind 3 SPA**. It was the `lithos/` subfolder on the `kusal/night-stadium-redesign` branch, promoted to the repo root. The `AGENTS.md` / `README.md` on `main` and the kusal branch describe an older Astro scaffold and do not apply here; ignore stray `.astro/` files. The package manager is pnpm (`packageManager` in `package.json`); `pnpm-lock.yaml` is the tracked lockfile, so install with `pnpm install` (npm commands below work for scripts).

## Commands

```bash
npm install
npm run dev        # Vite dev server
npm run build      # tsc -b && vite build → dist/
npm run preview
npx tsc -p tsconfig.app.json --noEmit   # type-check only
```

There is no test suite and no linter. `tsconfig.app.json` is strict with `noUnusedLocals` / `noUnusedParameters`, so unused imports break `npm run build`.

## Environment

Vite public env vars (see `.env.example`, typed in `src/vite-env.d.ts`, read in `src/lib/api.ts`). They must also be set in Vercel project settings, since `.vercelignore` excludes `.env*`:

- `VITE_API_BASE_URL` — FastAPI backend (`spiritx-registration_and_submission`), no trailing slash.
- `VITE_TURNSTILE_SITE_KEY` — Cloudflare Turnstile site key. Without it the widget renders nothing and form submit stays disabled.
- `VITE_REGISTRATION_OPEN` — `"true"` swaps the countdown on `#/register` for the live registration form. **Ignored while `registrationClosed` (a constant in `src/lib/api.ts`) is `true`**, which it is now: registration has ended.
- **Link-only extension** — while `registerPageOpen` (also in `src/lib/api.ts`) is `true`, `#/register` still shows the registration form, with a HackSL community notice (in `TeamRegisterForm`); no register buttons appear anywhere else. The share link is `https://spiritx.moraspirit.com/#/register` (the `#` is required). It is not secret and membership is not checked. To open it: set `registerPageOpen = true`, merge, and set `REGISTRATION_OPEN=true` in the API's `.env` (with no past `REGISTRATION_DEADLINE`), then restart the API. To close it: set both back to `false`.
- `VITE_PROPOSALS_OPEN` / `VITE_PROTOTYPES_OPEN` — `"true"` shows that form in the team-code portal (`TeamPortal`) on `#/portal`; the nav's "Team login" pill appears when either is on. The API's `PROPOSALS_OPEN` / `PROTOTYPES_OPEN` and deadlines are the real gate. A team can replace its proposal until the proposal deadline: `ProposalForm` shows the title and time from `/teams/me` with a "Replace proposal" button, which stays hidden if the API does not send `proposal_title`.
- `VITE_PROPOSAL_DEADLINE` — the same ISO value as the API's `PROPOSAL_DEADLINE` (e.g. `2026-12-03T23:59:00+05:30`). `ProposalForm` shows it and switches to a "closed" card once it passes (or when the API answers 403). The proposal template comes two ways, both rendered by `ProposalTemplateLink`: a Word download, `public/SpiritX_2.0_Team_Proposal_Template.docx` (`PROPOSAL_TEMPLATE_DOCX_URL`), and the shared Google Doc (`PROPOSAL_TEMPLATE_GDOC_URL`, new tab). Teams edit it and upload a PDF.

## Architecture

**Page structure** — the site is one long scrolling home page plus two form pages (register, team portal). `src/pages/Home.tsx` stacks the sections in story order: `ChallengeHero` (`#hero`) → `ChallengeIntro` (`#about`) → `TracksSection` (`#challenge`: six non-binding sport-tech directions from the delegate booklet, plus the five-step path; there are no official tracks) → `TimelineSection` (`#timeline`) → `PrizesSection` (`#prizes`, mock amounts in `PODIUM`/`EXTRAS`) → `HeroSection` (`#experience`) → `StudioShowcase` + `SpiritGallery` (wrapped in `#stories`) → `PartnersSection` (`#partners`, equal cards from `PARTNERS`: MoraSpirit 360 (organizer), Fcode Labs (knowledge), Scouts (robotics), Circles (bronze); trimmed logos in `public/partners/`) → `RegisterSection` (`#register`) → `FaqSection` (`#faq`, accordion; some answers marked MOCK in `FAQS`) → `ContactSection` (`#contact`, seven real contacts in a looping carousel, its `CHAIRS` array) → `Footer` (a compact band: brand, Register/Contact/email links, socials). `src/pages/Register.tsx` (`#/register`) holds the registration form (or the countdown). `src/pages/Portal.tsx` (`#/portal`) holds the team portal: code login with the proposal template (.docx download and Google Docs link) and a register link, then the open submission forms. While the proposal round is live (`proposalsAcceptingNow()`), `ProposalCallout` sits between the hero and `#about` (not a `SECTIONS` entry) and SiteNav shows an outline "Team login" pill beside Register (not while the main button is "Submit proposal", see `primaryCta`). `SmoothScroll` intercepts only section anchors (`#faq`); route links (`#/register`) go to the hash router, since `#register` is also a home section id. `PRODUCT.md` records the audience and design principles behind this ("the story keeps going": nothing should look like an ending before the footer).

**Routing** — `src/useHashRoute.ts` is a hand-rolled hash router with three real routes, `/`, `/register` and `/portal`. Links to sections are plain `<a href="#tracks">`; `html { scroll-behavior: smooth }` does the scrolling natively, and every section has an `id` from `SECTIONS`. The hook only intervenes when the page changes (it jumps to the requested section after the new page renders), for first-load deep links, and for legacy `#/tracks`, `#/experience`, `#/studio` links, which it rewrites to `#tracks`/`#experience`/`#stories`. Call `useHashRoute()` once, in `App`, and pass the route down; it owns the `hashchange` listener. Use `primaryCta(label)` from `src/lib/api.ts` for every main CTA button and hide the button when it returns `null`. With registration closed it returns "Submit proposal" → `#/portal` until the proposal deadline, then `null`; with it open it returns the given label and `REGISTER_HREF` (the countdown section until `VITE_REGISTRATION_OPEN` is true, then `#/register`).

**Nav** — `SiteNav` is rendered once by `App`, `position: fixed`, above every section (sections use `isolate` so their own z-indexes can't cover it). On home, `useScrollSpy` (the last section whose top has passed 40% of the viewport) drives the active tab, and the pill slides between tabs with motion `layoutId="nav-pill"`. `#hero` counts as the "about" tab. Adding a section means: give it an id and add it to `SECTIONS` (useHashRoute) and `SPY_IDS` (SiteNav), plus `TABS` if it should get a nav tab. Sticky or pinned stages need top padding (~6rem) so their headings clear the fixed nav.

**Theming (dark only)** — the site is dark-only ("Night Stadium"): `index.html` ships `<html class="dark">`, `theme.tsx` keeps the `dark` class on and exposes a constant `useTheme()`, and `usePrefersLight()` always returns false. There is no toggle. The light-mode CSS, `themedArtStyle` light variants and `usePrefersLight` branches are dead code left in place; delete them if you want a cleanup.
- Colour tokens are HSL triplets in `src/index.css`; `tailwind.config.js` maps them to Tailwind colours (`background`, `foreground`, `primary`/`brand`, `brand-ink`, `muted`, `border`, ...). Use these tokens, not raw colours.
- `brand` is the button fill; `brand-ink` is for brand-blue text, icons and indicators.

**Section atmosphere** — plain sections get a `SectionBackdrop` (photo + page-colour veil whose edges fade into neighbours; `tone="duotone"` tints daylight event photos Spirit X blue; `sticky` for pinned sections like Tracks). Light mode raises the veil a lot for night photos (they turn grey otherwise). About's floodlight beams and the Prizes spotlight are pure CSS (`.challenge-intro::before`, `.prizes-glow`). Stock backgrounds in `public/media/bg/` are from Unsplash (free licence).

**Styling** — mostly Tailwind utilities. Larger bespoke sections have plain CSS imported by the component: `src/components/footer.css` (`.site-footer`), `src/components/studio.css` (scoped under `.studio-page`). Shared global classes (`.eyebrow`, `.liquid-glass`, `.hero-display`, `.text-legible`, `.spotlight-reveal`, `.ambient-video`, hero keyframes) are in `src/index.css`. Fonts: Readex Pro (sans) and Instrument Serif (`.hero-display`, `font-serif`), both loaded from Google Fonts in `index.html`. Import alias `@/` → `src/` (configured in both `vite.config.ts` and `tsconfig.app.json`).

**Motion conventions** — every animation must degrade under `prefers-reduced-motion` (CSS media query or a `matchMedia` check in the effect), and background videos also stop under Save-Data. Follow the existing patterns:
- `AmbientVideo` — muted looping background video. It sets the `muted`/`playsinline` attributes iOS needs, plays only while intersecting, retries playback on first tap, and picks a portrait cut once per mount.
- `ChallengeHero`'s `HeroLoopVideo` — fades the home video through black at its loop seam instead of using `loop`.
- `useSpotlight(ref)` — drives the `.spotlight-reveal` mask through `--spot-x`/`--spot-y` CSS vars (follows the pointer on desktop, drifts on touch), with no React re-renders.
- Scroll reveals — spread `revealOnce` plus a variant (`rise`, `lift`, `stagger()`) from `src/motion.ts` onto a motion element. `App` wraps everything in `<MotionConfig reducedMotion="user">`. The CSS-keyframe chapter openers (`HeroSection`'s `.hero-anim`, `StudioShowcase`'s studio.css entrances) are paused until motion's `useInView` adds `.in-view` to their `.reveal-scope` / `.studio-page` wrapper.
- `TracksSection` — `ContainerScroll`/`CardTransformed` in `src/components/ui/animated-cards-stack.tsx` (motion `useScroll`). It mirrors their step maths (`STEPS = TRACKS.length + 1`, offset `['start center', 'end end']`) for `scrollToTrack` and the active index; keep them in sync if either changes.
- `TimelineSection` — a pinned stage (`useScroll` over a section `100 + N*85` svh tall) that pans a strip of milestone panels sideways, fills a rail and swaps a ghost numeral. Milestones are the `MILESTONES` array at the top of the file: fill in `when` and `date` as dates are confirmed; `date` drives the "you are here" / "up next" chip. Under reduced motion it renders `StaticTimeline` (a plain grid) instead.
- Continuous loops pause off screen: the home hero video, `HeroDustCanvas`, the gallery auto-spin and the footer's `OriginalLinePulse` all stop when their element leaves the viewport. Keep that property for anything new that animates every frame, since everything now lives on one page.
- `#root` uses `overflow-x: clip` (not `hidden`) so `position: sticky` keeps working for the tracks, timeline and gallery stages.

**Registration backend** — `src/lib/api.ts` is the only network layer:
- `TeamRegisterForm` is a four-step form (Team → Leader → Members → Review). Each step is validated client-side with the same rules as the API schema; server field errors (`leader.email`, `members.0.name`, ...) jump back to the step that owns them. Turnstile renders only on the Review step.
- `registerTeam` sends a JSON POST to `/teams/register` with `cf_turnstile_response` in the body.
- Teams have no accounts: registration emails the leader a private `SX-…` team code. `TeamPortal` is the "team login": it checks the code with `getTeamStatus` (`GET /teams/me`), keeps it in `sessionStorage` for the tab, then shows `ProposalForm` and `PrototypeForm` (or a "received" state per `/teams/me`).
- `submitProposal` sends a multipart POST to `/proposals/` with the `X-Team-Code` header and the Turnstile token under the hyphenated field `cf-turnstile-response`. `submitPrototype` sends JSON to `/prototypes/` with `X-Team-Code` and `cf_turnstile_response`.
- Turnstile tokens are single-use, so every form remounts its widget (a `captchaKey`) after each attempt.
- Errors are normalised into `ApiError` (including Pydantic 422 arrays mapped to per-field messages, and 429 rate limiting).
- `Turnstile.tsx` lazy-loads the Cloudflare script once and renders explicitly.
- `RegisterPanel` shows "Registration closed" while `registrationClosed` is set; otherwise it counts down to `REGISTRATION_OPENS_AT` (1 Nov 2026, +05:30). The closed state also hides the portal's "Register your team" links and the "Registering" FAQ.

**Static assets** — `public/media/` holds videos (each with a `.webp` poster and often a `-portrait` cut) and the day/night artwork. `public/brand/` has the MoraSpirit 360 PNGs, which have opaque backgrounds, so `OrganizerBadge` paints a matching chip. The Spirit X wordmark is inline SVG in `BrandLogo.tsx`: its letters use `currentColor` and the X uses `brand-ink`. SEO, OpenGraph and JSON-LD event metadata live in `index.html`.
