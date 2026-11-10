# Architecture

Living document: update it when a decision changes. Last updated: Phases 2 and 3 (10 Nov 2026).

## Decisions

| Topic        | Decision                                                                                                                                        |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Languages    | English, French, Arabic from day one; Arabic right-to-left. English at `/`, French at `/fr`, Arabic at `/ar`.                                   |
| Brand        | Temporary working name, defined only in `src/config/brand.ts` (enforced by a test).                                                             |
| Admin UI     | English only.                                                                                                                                   |
| Admin access | Secret path (`ADMIN_PATH`), staff sessions only. Everyone else gets the normal 404, `/admin` is never served, and there is no admin login page. |
| Payments     | Modular providers. Bank transfer now (confirmed by staff, audit-logged); CMI planned (needs an acquirer contract and the official kit).         |
| Currency     | MAD (`DEFAULT_CURRENCY`), amounts stored in minor units.                                                                                        |
| Checkout     | Requires an account (sign-up inline), so every order can be tracked.                                                                            |
| Example data | Example plans are flagged `isSample`, always badged "Example", and hidden unless `SHOW_SAMPLE_CONTENT=true` (never in production).              |
| Ordering now | Until checkout exists (Phase 6), "Order this plan" opens the contact form pre-filled with the plan and duration, and says so on the page.       |

## Design system

- **Identity ("calm cinema"):** ink-graphite surfaces in dark mode, warm paper in light mode, one amber signature colour
  for primary actions, focus and highlights. No neon and no heavy gradients: one soft glow in the hero.
- **Tokens:** all colours are OKLCH CSS variables in `src/app/globals.css`, exposed to Tailwind (`bg-card`,
  `text-brand-text`, `bg-status-success-bg`…). Components never use raw colours. Contrast was checked for body
  text, muted text, links, form borders (3:1) and focus rings in both themes, and axe re-checks every page in the
  end-to-end tests.
- **Themes without a script:** the visitor's choice (light, dark, automatic) is a cookie. The server renders the class
  on `<html>`; "automatic" uses `prefers-color-scheme`. That gives no flash and no inline script to allow in the CSP.
- **Type:** Figtree for Latin and Readex Pro for Arabic, both self-hosted by `next/font`. Body text is 17px with tall
  lines (1.65; 1.85 in Arabic), and letter-spacing is never applied to Arabic (it breaks the joined letters).
- **Comfort for every age:** buttons and links are at least 44px high, inputs use 16px text (no zoom on iOS), and focus
  rings are always visible. Animations are short and off for visitors who ask for reduced motion. Statuses always pair
  an icon and a text label, never colour alone.
- **Components:** shadcn/ui on Base UI primitives (RTL-aware), re-sized for touch: button, input, textarea, label,
  accordion, sheet (mobile menu, opens from the end side), dropdown menu, badge, card, separator. Shared pieces:
  `OrderStatusBadge` (the 8 statuses), `SectionHeading`, `UnavailableNotice`, `NotFoundView`.

## Public site

| Page       | What it does                                                                                                                                                                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`        | Hero with two CTAs, benefits, plans preview, how it works (`#how-it-works`), FAQ preview, support band, Organization/WebSite JSON-LD                                                     |
| `/plans`   | Duration selector (links, `?duration=12`), plan cards (total and monthly equivalent, devices, features), comparison (table on wide screens, stacked on phones), plan FAQ                 |
| `/about`   | Commitments and way of working, with no invented facts (no founding year, customer counts or team size)                                                                                  |
| `/faq`     | Published questions by category, with instant search that ignores accents and Arabic diacritics                                                                                          |
| `/contact` | Validated form → support ticket `TKT-…` + confirmation email; honeypot, rate limits (5 per IP and 3 per email per 10 min); email, WhatsApp and response time appear only when configured |
| `/legal/*` | Terms, privacy and refunds skeletons listing what each section must contain (law 31-08, CNDP/law 09-08), marked as drafts                                                                |

- **Database outage:** sections that read the database (`loadSafely`) show a "temporarily unavailable" notice instead
  of breaking the page; connections time out after 5 seconds.
- **SEO:** every page has a localized title, description, canonical URL and hreflang alternates (`x-default` =
  English). The sitemap lists the 8 pages in the 3 languages, and the Open Graph image is generated from the brand
  config.

## Stack

Next.js 16.4 (App Router, Turbopack) · React 19.3 · TypeScript (strict) · Tailwind CSS 4.3 · shadcn/ui (Base UI
primitives, RTL enabled) · Lucide · Prisma 7.10 with node-postgres · PostgreSQL 17 · Zod 4 · Better Auth 1.7 ·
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
- Messages live in `messages/{en,fr,ar}.json`. Tests enforce identical keys and placeholders, Arabic script in the
  Arabic file, ICU-safe apostrophes, and no hard-coded brand name.
- Catalog content (plans, FAQ) is stored as localized JSON `{ en, fr, ar }`.

## Testing

| Layer       | Command                             | Covers                                                                                                                                                                                                                                                                                                                               |
| ----------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit        | `npm test`                          | order state machine, references, payment registry and configuration, CSP, encryption, env validation, admin paths, translations (keys, placeholders, tags, script), brand isolation, roles vs migration, money formatting, pricing and comparison, search folding, contact validation, theme preference                              |
| Integration | `npm run test:integration`          | webhook processing (duplicates, concurrency, amount, currency and provider mismatches, out-of-order events, refunds), bank-transfer confirmation and audit trail, signed webhook pipeline, append-only audit log, staff detection, proxy routing, contact tickets (honeypot, rate limits), rate limiter, plan and FAQ queries        |
| End-to-end  | `npm run build && npm run test:e2e` | hidden admin, three languages and RTL, every page × 3 languages (one h1, metadata, canonical, hreflang), no sideways scrolling at 320px, axe WCAG 2.1 AA in light and dark, theme memory, mobile menu, plan durations and ordering, contact form with email delivery, sitemap, OG image, CSP nonce on every script, security headers |

## Roadmap

| Phase | Scope                                                       | Status               |
| ----- | ----------------------------------------------------------- | -------------------- |
| 1     | Setup and architecture                                      | **done (in review)** |
| 2     | Design system, typography, themes, components               | **done (in review)** |
| 3     | Public website, responsive, SEO                             | **done (in review)** |
| 4     | Authentication flows and customer dashboard                 | next                 |
| 5     | Plans, orders, subscriptions                                |                      |
| 6     | Checkout and payments (bank transfer UI; CMI once approved) |                      |
| 7     | AI assistant and WhatsApp                                   |                      |
| 8     | Admin dashboard                                             |                      |
| 9     | Security, accessibility, testing, optimization              |                      |
