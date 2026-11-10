import { randomInt } from "node:crypto";

/**
 * Human-friendly references for orders and tickets, e.g. ORD-7KQ2-M9XA.
 * Crockford base32 alphabet (no I, L, O, U — nothing to misread on the phone or
 * in a bank-transfer memo). Random, not sequential: a reference reveals nothing
 * about order volume. Uniqueness is enforced by the database; callers retry on
 * the (≈1 in 10¹²) collision.
 */
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export type ReferencePrefix = "ORD" | "TKT";

export const REFERENCE_PATTERN = /^(ORD|TKT)-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;

export function generateReference(prefix: ReferencePrefix): string {
  const group = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${prefix}-${group()}-${group()}`;
}

/** Normalizes user input ("ord 7kq2 m9xa", "ORD-7KQ2-M9XA ") to the canonical form. */
export function normalizeReference(input: string): string {
  const compact = input.toUpperCase().replace(/[^0-9A-Z]/g, "");
  if (compact.length !== 11) return input.trim().toUpperCase();
  return `${compact.slice(0, 3)}-${compact.slice(3, 7)}-${compact.slice(7)}`;
}
