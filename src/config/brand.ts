/**
 * Brand identity — the ONLY place the product name is written.
 *
 * To rebrand:
 *   1. Change the values below.
 *   2. Replace the files in /public/brand (same file names) and src/app/icon.svg.
 * Nothing else needs to change: UI copy uses the `{brand}` placeholder
 * (messages/*.json), which is filled in from this file when messages load.
 * A unit test (tests/unit/brand/brand-isolation.test.ts) fails if the name is
 * hard-coded anywhere else in src/ or messages/.
 */
export const brand = {
  /** Product name shown in the UI, page titles and emails. */
  name: "Tribuna",
  /** Registered company name for receipts, invoices and the footer. */
  legalName: "Tribuna",
  /** Chosen by the business on 11 Nov 2026 (domain and trademark checks still to do). */
  isWorkingName: false,
  /** Single-colour mark (uses currentColor via CSS mask), square. */
  markPath: "/brand/mark.svg",
} as const;

export type Brand = typeof brand;
