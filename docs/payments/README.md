# Payments

## How providers plug in

```
src/features/payments/
  types.ts            the provider contract (PaymentProvider, PaymentProviderModule, VerifiedPaymentEvent)
  registry.ts         known modules + createPaymentRegistry() (fails fast on unknown/planned/misconfigured)
  server.ts           the enabled registry for this deployment (from PAYMENT_PROVIDERS)
  providers/
    bank-transfer.ts  ready — manual flow, confirmed by staff
    cmi.ts            planned — cannot be enabled yet
  webhook-handler.ts  generic callback handling: size limit → provider.verify(raw body) → process
  process-event.ts    applies a verified event exactly once (idempotent, order row locked, amounts checked)
  manual-payments.ts  staff confirmation / rejection of bank transfers (audit-logged)
```

A provider declares its **flow** (`redirect` to a hosted page, or `manual`), its supported currencies, how to
**initiate** a payment (a form to auto-submit, a URL, or bank instructions), and optionally a **webhook**
capability: `verify()` checks authenticity on the exact raw body and returns a normalized `VerifiedPaymentEvent`, and
`respond()` builds the acknowledgement the provider expects. It can also ask for extra CSP `form-action` origins
(for a hosted payment page).

### Adding or replacing a provider

1. Create `providers/<id>.ts` exporting a `PaymentProviderModule` with its own Zod-validated env variables.
2. Add it to `PAYMENT_PROVIDER_MODULES` in `registry.ts`.
3. Enable it: `PAYMENT_PROVIDERS=bank_transfer,<id>` plus its variables.

No migration is needed: orders and payments store the provider id as text. Callbacks arrive at
`POST /api/webhooks/<id>`; only enabled providers with a webhook capability are routed (others get a 404).

## Rules that apply to every provider

- Prices and totals come from the database, never from the browser.
- Only a **verified** provider event, or a staff confirmation of a manual payment, can mark an order paid or refunded
  (enforced by the order state machine, `src/features/orders/status.ts`).
- Return pages (`okUrl`/`failUrl` style) are display-only. They read the order status from the database.
- Each event is processed once: `(provider, eventId)` is unique, and duplicates, including concurrent ones, are no-ops.
- Amount, currency and provider must match the stored order. A verified payment that doesn't match is never
  applied. It is flagged for a human, and the same applies to payments for cancelled orders, double payments and
  partial refunds.
- A provider transaction id or bank reference can belong to only one order.
- Every status change writes the customer timeline (`order_events`) and the audit log in the same transaction. The
  audit log is append-only at the database level.

## Bank transfer flow

1. At checkout (Phase 6) the customer chooses bank transfer. The order is created as **Pending payment** and the
   customer receives the bank details plus the order reference to write in the transfer memo.
2. Optionally, the customer says "I've sent the transfer", which moves the order to **Payment processing** (still
   unpaid, awaiting verification).
3. A staff member with `payments:confirm` (administrators by default; support agents cannot) checks the bank
   statement and confirms with the bank reference and the amount received. The amount must equal the order total.
   The order becomes **Paid**.
4. If the transfer is not on the statement, staff can reject the declaration, and the order returns to **Pending
   payment** with an optional message to the customer.

Each confirmation records who confirmed it, when, from which IP, the bank reference, the amount and the note, in
the audit log. Implemented and tested now; the admin screens come in Phase 8.

Configuration: `BANK_TRANSFER_ACCOUNT_HOLDER`, `BANK_TRANSFER_BANK_NAME`, and `BANK_TRANSFER_RIB` (24-digit Moroccan
RIB) and/or `BANK_TRANSFER_IBAN`, optional `BANK_TRANSFER_SWIFT`.
