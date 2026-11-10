# Architecture

Living document: update it when a decision changes. Last updated: Phase 1 (10 Nov 2026).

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

| Layer       | Command                             | Covers                                                                                                                                                                                                                                           |
| ----------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Unit        | `npm test`                          | order state machine, references, payment registry and configuration, CSP, encryption, env validation, admin paths, translations, brand isolation, roles vs migration                                                                             |
| Integration | `npm run test:integration`          | webhook processing (duplicates, concurrency, amount, currency and provider mismatches, out-of-order events, refunds), bank-transfer confirmation and audit trail, signed webhook pipeline, append-only audit log, staff detection, proxy routing |
| End-to-end  | `npm run build && npm run test:e2e` | hidden admin (indistinguishable 404s, no leaks), three languages and RTL, nonce on every script, no CSP violations, security headers                                                                                                             |

## Roadmap

| Phase | Scope                                                       | Status               |
| ----- | ----------------------------------------------------------- | -------------------- |
| 1     | Setup and architecture                                      | **done (in review)** |
| 2     | Design system, typography, themes, components               | next                 |
| 3     | Public website, responsive, SEO                             |                      |
| 4     | Authentication flows and customer dashboard                 |                      |
| 5     | Plans, orders, subscriptions                                |                      |
| 6     | Checkout and payments (bank transfer UI; CMI once approved) |                      |
| 7     | AI assistant and WhatsApp                                   |                      |
| 8     | Admin dashboard                                             |                      |
| 9     | Security, accessibility, testing, optimization              |                      |
