# Architecture

Living document: update it when a decision changes. Last updated: Phase 4 and the design revision (11 Nov 2026).

## Decisions

| Topic        | Decision                                                                                                                                        |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Languages    | English, French and Spanish: English at `/`, French at `/fr`, Spanish at `/es`. Arabic removed on 11 Nov 2026 (layouts stay RTL-ready).         |
| Brand        | Temporary working name, defined only in `src/config/brand.ts` (enforced by a test).                                                             |
| Admin UI     | English only.                                                                                                                                   |
| Admin access | Secret path (`ADMIN_PATH`), staff sessions only. Everyone else gets the normal 404, `/admin` is never served, and there is no admin login page. |
| Payments     | Modular providers. Bank transfer now (confirmed by staff, audit-logged); CMI planned (needs an acquirer contract and the official kit).         |
| Currency     | EUR (`DEFAULT_CURRENCY`, must match `prisma/catalog.ts`), amounts stored in minor units.                                                        |
| Checkout     | Requires an account (sign-up inline), so every order can be tracked.                                                                            |
| Catalogue    | One subscription, four durations: 1 month €9.99, 3 months €19.99, 6 months €34.99, 12 months €49.99 (`prisma/catalog.ts`, seeded).              |
| Savings      | "Best value" and "x% less than paying monthly" are computed from the prices (rounded down), never typed by hand.                                |
| Demo data    | Development only: a demo customer with orders in every status (`SEED_DEMO_DATA`), made through the real order flows.                            |

## Design system

- **Identity (night + lime):** one dark theme, like a stadium at night or a cinema, following the owner's
  redesign mockup (Nov 2026). Lime (`#c8f031`) is the only action colour (buttons, focus, the selected plan,
  highlights); red means "live", gold a note. No light theme and no theme switch: `<html class="dark">` is rendered by
  the server, so nothing flashes and no script is needed.
- **Tokens:** all colours are CSS variables in `src/app/globals.css`, exposed to Tailwind (`bg-card`, `text-subtle`,
  `bg-status-success-bg`…). Components never use raw colours. Contrast was checked for body text, muted and subtle
  text, links, form borders (3:1) and focus rings, and axe re-checks every page in the end-to-end tests.
- **Type:** Barlow for reading and Barlow Condensed for the big uppercase display titles (`display` utility,
  `SectionHeading` with an optional lime `eyebrow`), both self-hosted by `next/font` (latin + latin-ext). Body text
  is 17px with tall lines. Header, footer and home sections use the wide frame (`wide-container`, 4vw gutters).
- **Home page:** a once-per-session intro (the brand name rising letter by letter; skipped for reduced motion), a
  rotating hero (4 slides, 9 s each, progress bars, pause button; it stops off-screen, in a hidden tab and for reduced
  motion, and only the visible slide's clip plays), rows of pictures by category (swipe or arrows, a clip preview on
  hover), a marquee of true facts, the plan cards, the steps, the promises beside a TV and a phone, the FAQ, and a
  closing email field over a drifting wall of pictures (`/sign-up?email=…`, plain GET form). Prices come from the
  database. Pictures are Pexels License footage with unknown people only (no famous players, crests, sponsors,
  broadcasters or titles); their captions describe a category and never name real matches or films. Credits and
  rejections: [media.md](media.md); files: `public/media`, listed in `src/config/media.ts`.
- **Header:** fixed; transparent over the home hero, solid (blurred) once the page scrolls and on every other page.
- **Motion:** content fades in on scroll with CSS scroll-driven animations (progressive: nothing is hidden waiting
  for JavaScript).
- **Comfort for every age:** buttons and links are at least 44px high, inputs use 16px text (no zoom on iOS), and focus
  rings are always visible. Animations are short and off for visitors who ask for reduced motion. Statuses always pair
  an icon and a text label, never colour alone.
- **Components:** shadcn/ui on Base UI primitives (RTL-aware), re-sized for touch: button, input, textarea, label,
  accordion, sheet (mobile menu, opens from the end side), dropdown menu, badge, card, separator. Shared pieces:
  `OrderStatusBadge` (the 8 statuses), `SectionHeading`, `UnavailableNotice`, `NotFoundView`.

## Public site

| Page       | What it does                                                                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`        | Picture-wall hero with email sign-up start, the four duration cards, how it works, three promises, FAQ preview, contact band, JSON-LD                                                    |
| `/plans`   | Duration buttons (native radios) synced with four horizontal cards (`?duration=12`), what every duration includes, plan FAQ                                                              |
| `/about`   | Commitments and way of working, with no invented facts (no founding year, customer counts or team size)                                                                                  |
| `/faq`     | Published questions by category, with instant search that ignores case and accents                                                                                                       |
| `/contact` | Validated form → support ticket `TKT-…` + confirmation email; honeypot, rate limits (5 per IP and 3 per email per 10 min); email, WhatsApp and response time appear only when configured |
| `/legal/*` | Terms, privacy and refunds skeletons listing what each section must contain (law 31-08, CNDP/law 09-08), marked as drafts                                                                |

- **Database outage:** sections that read the database (`loadSafely`) show a "temporarily unavailable" notice instead
  of breaking the page; connections time out after 5 seconds.
- **SEO:** every page has a localized title, description, canonical URL and hreflang alternates (`x-default` =
  English). The sitemap lists the 8 pages in the 3 languages, and the Open Graph image is generated from the brand
  config.

## Accounts, checkout and order tracking (Phase 4)

| Page                                  | What it does                                                                                                                               |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `/sign-up`                            | Name, email, password (10–128). Same answer for new and existing addresses; an existing owner gets an "you already have an account" email  |
| `/verify-email`                       | Landing of the confirmation link: signs the customer in and opens the account, or explains an expired link                                 |
| `/sign-in`                            | Email + password, `?next=` limited to `/account…` and `/checkout…`; an unconfirmed address gets a fresh link                               |
| `/forgot-password`, `/reset-password` | Reset by email (link valid 1 hour); every session is signed out after a reset                                                              |
| `/checkout`                           | Duration (native radios), payment method (bank transfer; card shown as "coming soon"), total recomputed on the server, one-time form token |
| `/account`                            | To-do (orders awaiting a transfer), current subscription, recent orders                                                                    |
| `/account/orders`                     | Every order with its status                                                                                                                |
| `/account/orders/[ref]`               | Five-step tracker, bank details with copy buttons, "I've made the transfer", cancel (unpaid only), summary, history, help link             |

- **Sessions:** Better Auth (email verification required, 7-day sessions). Forms are server actions that call
  `auth.api` directly, so they apply their own rate limits (`src/features/auth/rate-limits.ts`); `/api/auth/*` keeps
  Better Auth's limiter. The proxy sends visitors without a session cookie from `/account` and `/checkout` to
  sign-in; every page and action re-checks the session.
- **Orders:** `createOrder` takes the price from the database, writes the order, its first timeline entry, the pending
  payment and the audit entry in one transaction, and is idempotent per form token. A customer can have at most 3
  unpaid orders. Customer actions (`declareTransfer`, `cancelOrder`) lock the order by reference **and** owner, so
  someone else's order is "not found" (404). Every status change goes through `transitionOrder`.
- **Emails:** "how to pay" (bank details, reference, link to the order) after checkout, in the customer's language.
- **Next (admin, Phase 6/8):** staff screens to confirm or reject transfers (`confirmManualPayment` is ready and
  tested), then activation with access details.

## Stack

Next.js 16.4 (App Router, Turbopack) · React 19.3 · TypeScript (strict) · Tailwind CSS 4.3 · shadcn/ui (Base UI
primitives) · Lucide · Prisma 7.10 with node-postgres · PostgreSQL 17 · Zod 4 · Better Auth 1.7 ·
next-intl 4 · nodemailer · Vitest 5 · Playwright 1.65. Exact versions are pinned in `package.json`.

Prisma is pinned to 7.10.1 because npm's `latest` tag for the CLI pointed at an 8.0 release candidate. Its config file
is `prisma7.config.ts`, which Prisma 7.10 looks for first.

## Layers

- `src/app` holds routes only: thin pages, layouts and route handlers.
- `src/features/<domain>` holds domain logic. Pure rules are separate from database code, so they can be unit-tested.
- `src/server` holds infrastructure: env, database, auth, authorization, audit, encryption, email and CSP. Modules
  that must never reach the browser import `server-only`.
- **Writes:** every write follows one path. Validate with Zod, authenticate, authorize (ownership or permission), run
  in a transaction, record the audit log. Server actions and route handlers are thin wrappers around services.

## Security model

- **CSP:** a strict Content-Security-Policy is built per request in `src/proxy.ts`.
  - Scripts need the request's nonce (`'strict-dynamic'`, no `unsafe-inline`).
  - Framing is denied; `form-action` is limited to the site plus the hosted pages of enabled payment providers.
  - **Trade-off:** nonces need per-request rendering, so Cache Components and partial prerendering are off. A
    prerendered shell cannot carry a nonce (Next.js documents the incompatibility). Pages render per request; data can
    still be cached. Revisit if Next.js adds nonce support to prerendered shells.
- **Other headers:** `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, HSTS in production,
  and no `X-Powered-By`.
- **Auth (Better Auth):**
  - email + password, with email verification required before a session exists;
  - password reset revokes other sessions;
  - sessions are stored in the database; cookies are httpOnly and SameSite, and Secure on HTTPS;
  - rate limits: sign-in 5/min, sign-up 5/10 min, reset 3/10 min, stored in Postgres.
  - `roleKey`, `locale` and `phone` cannot be set through Better Auth's public endpoints (`input: false`).
- **Authorization:**
  - Roles live in the database (`roles`), with defaults in `src/server/authz/permissions.ts`; a test keeps the
    migration and the code in sync.
  - Customers have no permissions. Support agents can read data and handle tickets, but cannot confirm payments,
    refund or change roles. Admins have every permission.
  - Customer data is always queried with the session's user id, so another customer's order is a 404.
- **The proxy is not the security boundary.** It only hides things. Layouts and every server action re-check the
  session and permissions (the 2025 middleware bypass, CVE-2025-29927, is why this matters).
- **Secrets:** environment variables are validated with Zod at startup. Subscription access details are encrypted
  with AES-256-GCM, bound to their row id.
- **Audit log:** append-only. A database trigger rejects UPDATE and DELETE.

### Hidden admin area

```
GET /<ADMIN_PATH>/orders ──proxy──► staff session? ── yes ─► rewrite to /admin/orders (noindex, no-store)
                                                     └─ no ──► locale routing → /en/<ADMIN_PATH>/orders → 404
GET /admin              ──proxy──► locale routing → /en/admin → 404          (staff included)
```

- **For everyone else, the admin area doesn't exist.** The 404 for the secret path is the same page as for any unknown
  URL (tested by comparing the rendered output).
- **Defence in depth:** `src/app/admin/layout.tsx` re-checks the staff session (and renders the generic 404 when it
  fails), and admin actions must call `requireStaffPermission()`.
- **No trace in public output.** The secret path is never rendered to non-staff and never listed in `robots.txt` or the
  sitemap. Admin pages send `X-Robots-Tag: noindex`.
- **Validation:** `ADMIN_PATH` is validated (at least 12 characters, no guessable words, no collision with public
  routes).
- **Planned hardening (Phase 8/9):** two-factor authentication for staff, and an optional IP allowlist.

## Payments

See `docs/payments/README.md` (architecture, rules, bank transfer flow) and `docs/payments/cmi.md` (research, status
and questions for the acquirer).

## Order lifecycle

```
PENDING_PAYMENT ─► PAYMENT_PROCESSING ─► PAID ─► PROCESSING ─► ACTIVE ─► EXPIRED
   │      ▲                │
   │      └──── failed ────┘
   └─► CANCELLED   (unpaid timeout · customer · staff)
PAID · PROCESSING · ACTIVE ─► REFUNDED
```

| Transition                 | Allowed causes                                                  |
| -------------------------- | --------------------------------------------------------------- |
| → PAID                     | verified provider event; staff verification of a manual payment |
| → REFUNDED                 | verified provider event; staff-recorded manual refund           |
| PAID → PROCESSING → ACTIVE | staff (provisioning)                                            |
| ACTIVE → EXPIRED           | scheduled job                                                   |
| → CANCELLED                | only before payment                                             |

All transitions go through `transitionOrder()`. It uses optimistic concurrency and writes the customer timeline and
the audit entry.

## Data model

`prisma/schema.prisma` covers access (users, sessions, accounts, verifications, rate limits, roles), catalog (plans,
prices by duration), orders (orders, items with price snapshots, status events), payments (payments, webhook events,
invoices, invoice sequence), subscriptions, support (tickets, messages), FAQ, assistant (conversations, messages) and
the audit log. Conventions are documented at the top of the schema file.

## Internationalization

- `next-intl` with `localePrefix: "as-needed"`. The first visit follows the browser language; the visitor's choice is
  remembered.
- `<html lang dir>` is set per locale. Number formatting uses Moroccan variants (`fr-MA`, `ar-MA`, with Western digits).
- Messages live in `messages/{en,fr,es}.json`. Tests enforce identical keys, placeholders and rich-text tags, ICU-safe
  apostrophes, French non-breaking spaces, Spanish ¿ and ¡, and no hard-coded brand name.
- Catalog content (plans, FAQ) is stored as localized JSON `{ en, fr, ar }`.

## Testing

| Layer       | Command                             | Covers                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | `npm test`                          | order state machine, references, payment registry and configuration, CSP, encryption, env validation, admin paths, translations (keys, placeholders, tags, typography), brand isolation, roles vs migration, money formatting, durations and savings, order tracker, sign-in redirects and form rules, search folding, contact validation, home texts for every slide and picture, price splitting                                                                                                                                                                                                                  |
| Integration | `npm run test:integration`          | webhook processing (duplicates, concurrency, amount, currency and provider mismatches, out-of-order events, refunds), bank-transfer confirmation and audit trail, signed webhook pipeline, append-only audit log, staff detection, proxy routing, contact tickets (honeypot, rate limits), rate limiter, catalogue and FAQ queries, checkout (server price, idempotency, limits), declaring and cancelling (owner only), customer order queries, demo data                                                                                                                                                          |
| End-to-end  | `npm run build && npm run test:e2e` | hidden admin, three languages, home page (slides, pause, intro once per session, rows and arrows, reduced motion, email to sign-up), plan cards synced with the duration buttons, sign-up with the emailed link, sign-in, checkout, "I've made the transfer", cancelling, orders private to their owner, every page × 3 languages (one h1, metadata, canonical, hreflang), no sideways scrolling at 320px, axe WCAG 2.1 AA, always-dark rendering, header turning solid, mobile menu, plan durations and ordering, contact form with email delivery, sitemap, OG image, CSP nonce on every script, security headers |

## Roadmap

| Phase | Scope                                                       | Status               |
| ----- | ----------------------------------------------------------- | -------------------- |
| 1     | Setup and architecture                                      | **done (in review)** |
| 2     | Design system, typography, themes, components               | **done (in review)** |
| 3     | Public website, responsive, SEO                             | **done (in review)** |
| 4     | Authentication flows and customer dashboard                 | **done (in review)** |
| 5     | Plans, orders, subscriptions                                | orders done; next    |
| 6     | Checkout and payments (bank transfer UI; CMI once approved) | customer side done   |
| 7     | AI assistant and WhatsApp                                   |                      |
| 8     | Admin dashboard                                             |                      |
| 9     | Security, accessibility, testing, optimization              |                      |
