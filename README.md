# Streaming subscription platform

Storefront and customer portal for streaming subscriptions: plans and checkout, a customer dashboard to track
orders and subscriptions, an AI assistant, WhatsApp support and a hidden admin area. English, French and Arabic
(right-to-left) from day one.

**Status: Phases 1–3 done (in review).** The public site works in three languages, in light and dark mode: home,
plans, about, FAQ, contact and legal drafts. Sign-in, the dashboard, checkout, the assistant and the admin screens
come next. The roadmap, decisions and trade-offs are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Requirements

- Node.js 22.12+ and npm 10
- Docker Desktop, only for local PostgreSQL and Mailpit (needed to run the app and the database tests)

## Getting started

```bash
npm install
cp .env.example .env   # then fill in the secrets (each variable is documented in the file)
npm run db:up          # PostgreSQL on port 5433 + Mailpit (http://localhost:8025)
npm run db:deploy      # apply the migrations
npm run db:seed        # roles + the first admin account (SEED_ADMIN_*), + example content if SEED_SAMPLE_CONTENT=true
npm run dev            # http://localhost:3000  (French: /fr, Arabic: /ar)
npm run db:down        # stop the containers when you are done
```

The app validates its configuration at startup and stops with a clear message if anything is missing.

**Example content:** in development, `SEED_SAMPLE_CONTENT=true` creates three example plans (always badged "Example")
and starter FAQ entries, and `SHOW_SAMPLE_CONTENT=true` displays them. Keep both `false` in production: example
plans are then never shown, even if they exist in the database.

## Scripts

| Script                     | What it does                                                           |
| -------------------------- | ---------------------------------------------------------------------- |
| `npm run dev`              | Development server                                                     |
| `npm run build` / `start`  | Production build / server                                              |
| `npm run check`            | Lint + type check + formatting + unit tests                            |
| `npm test`                 | Unit tests (no database)                                               |
| `npm run test:integration` | Database tests: payments, audit log, hidden admin (needs `db:up`)      |
| `npm run test:e2e`         | Browser tests against the production build (run `npm run build` first) |
| `npm run db:migrate`       | Create a migration after changing `prisma/schema.prisma`               |
| `npm run db:studio`        | Browse the database                                                    |

Screenshots for review: `REVIEW_SCREENSHOTS=1 npx playwright test review-screenshots` (saved in `test-results/review`).

## Project structure

```
src/
  app/                 routes only — [locale]/ (public site), admin/ (staff), api/
  components/          UI (ui/ = shadcn primitives)
  config/brand.ts      the product name and logo paths — the only place they are written
  features/            domain logic: orders/ (state machine), payments/ (providers, webhooks, bank transfers)
  i18n/                locales, routing, message loading
  server/              env validation, database, auth, permissions, audit log, encryption, email, CSP
  proxy.ts             CSP nonce, hidden admin routing, locale routing
messages/              en.json · fr.json · ar.json
prisma/                schema, migrations, seed
tests/                 unit · integration · e2e
docs/                  architecture, payments
```

## Rebranding

The name is a temporary working name. To change it, edit `src/config/brand.ts` and replace `public/brand/mark.svg` and
`src/app/icon.svg`. Translations use a `{brand}` placeholder, and a test fails if the name is written anywhere else.

## Admin area

- Served only at `/<ADMIN_PATH>` (secret, set per environment) and only to staff accounts (support, admin).
- Everyone else, signed in or not, gets the normal "page not found", identical to any unknown URL. `/admin` itself is
  never served, there is no admin login page, and the address appears in no public page, `robots.txt` or sitemap.
- Staff sign in through the normal sign-in page (Phase 4), then open the admin address.
- The secret address hides the area; it does not protect it. Every admin page and every admin action checks the
  session and the permission on the server.

## Payments

Each payment provider is a module in `src/features/payments/providers/`, listed in `registry.ts` and enabled with
`PAYMENT_PROVIDERS`. See [docs/payments/README.md](docs/payments/README.md).

- **Bank transfer:** ready. The order stays unpaid until a staff member with `payments:confirm` confirms the transfer;
  every confirmation is written to the audit log.
- **CMI (cards):** planned. Blocked on the acquirer contract and the official integration kit; see
  [docs/payments/cmi.md](docs/payments/cmi.md).
