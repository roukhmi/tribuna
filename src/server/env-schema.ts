import { z } from "zod";
import { locales } from "@/i18n/config";

/**
 * Environment contract. Pure module (no server-only import) so scripts and tests
 * can validate an environment too. Provider-specific variables (BANK_TRANSFER_*,
 * CMI_*) are validated by their payment provider module, not here.
 */

/** URL segments used by the public site. The secret admin path must not collide. */
export const RESERVED_PATH_SEGMENTS: ReadonlySet<string> = new Set([
  ...locales,
  "admin",
  "api",
  "_next",
  "dashboard",
  "account",
  "checkout",
  "plans",
  "about",
  "faq",
  "contact",
  "legal",
  "sign-in",
  "sign-up",
  "forgot-password",
  "reset-password",
  "verify-email",
  "brand",
  "robots.txt",
  "sitemap.xml",
]);

const GUESSABLE_ADMIN_WORDS = /admin|staff|backoffice|back-office|manage|panel|dashboard|console|portal/;

export const adminPathSchema = z
  .string()
  .min(12, "must be at least 12 characters so it cannot be guessed")
  .max(64, "must be at most 64 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "may only contain lowercase letters, digits and single dashes")
  .refine((value) => !RESERVED_PATH_SEGMENTS.has(value), "collides with a public route")
  // The proxy skips these prefixes, so such an admin path would be unreachable.
  .refine(
    (value) => !["api", "opengraph-image", "twitter-image"].some((prefix) => value.startsWith(prefix)),
    "must not start with 'api', 'opengraph-image' or 'twitter-image'",
  )
  .refine(
    (value) => !GUESSABLE_ADMIN_WORDS.test(value),
    "must not contain guessable words such as 'admin', 'panel' or 'dashboard'",
  );

const base64Key32 = z
  .string()
  .refine(
    (value) => /^[A-Za-z0-9+/]+={0,2}$/.test(value) && Buffer.from(value, "base64").length === 32,
    "must be 32 random bytes encoded as base64 (node -e \"console.log(require('crypto').randomBytes(32).toString('base64'))\")",
  );

const booleanFromString = z.enum(["true", "false"]).transform((value) => value === "true");

const providerList = z
  .string()
  .transform((value) =>
    value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
  )
  .pipe(z.array(z.string().regex(/^[a-z][a-z0-9_]*$/, "provider ids are lowercase snake_case")));

export const serverEnvSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    APP_URL: z.url({ protocol: /^https?$/ }).transform((value) => value.replace(/\/+$/, "")),
    DATABASE_URL: z.string().regex(/^postgres(ql)?:\/\//, "must be a PostgreSQL connection string"),
    BETTER_AUTH_SECRET: z.string().min(32, "must be at least 32 characters"),
    ADMIN_PATH: adminPathSchema,
    ENCRYPTION_KEY: base64Key32,
    CRON_SECRET: z.string().min(32, "must be at least 32 characters").optional(),

    /**
     * Email delivery (any SMTP provider). Optional: without SMTP_HOST the site runs
     * without email — accounts work without confirmation, and customers who forget
     * their password contact support (see emailDeliveryEnabled).
     */
    SMTP_HOST: z.string().min(1).optional(),
    SMTP_PORT: z.coerce.number().int().min(1).max(65535).optional(),
    SMTP_SECURE: booleanFromString.default(false),
    SMTP_USER: z.string().min(1).optional(),
    SMTP_PASSWORD: z.string().min(1).optional(),
    MAIL_FROM: z.string().min(3).optional(),

    /** Currency of the catalogue prices shown and sold (ISO-4217). */
    DEFAULT_CURRENCY: z
      .string()
      .regex(/^[A-Z]{3}$/, "must be an ISO-4217 code such as EUR")
      .default("EUR"),
    // Empty: no payment method set up yet; checkout says ordering opens soon.
    PAYMENT_PROVIDERS: providerList.default([]),

    WHATSAPP_NUMBER: z
      .string()
      .regex(/^[1-9]\d{7,14}$/, "international format, digits only (e.g. 212600000000)")
      .optional(),
    OPENAI_API_KEY: z.string().min(1).optional(),
    OPENAI_MODEL: z.string().min(1).optional(),

    /** Public support contact shown on the contact page and used for staff notifications. */
    SUPPORT_EMAIL: z.email().optional(),
    /** Typical reply delay shown to customers (only when set, so we never promise an invented delay). */
    SUPPORT_RESPONSE_HOURS: z.coerce.number().int().min(1).max(168).optional(),

    /**
     * Seller details printed on invoices (all optional; missing lines are left out).
     * SELLER_LEGAL_IDS is one line, e.g. "ICE 001234567000089 · IF 12345678 · RC 123456".
     * SELLER_VAT_NOTE explains the VAT, e.g. "TVA non applicable (auto-entrepreneur)".
     */
    SELLER_NAME: z.string().trim().min(2).max(120).optional(),
    SELLER_ADDRESS: z.string().trim().min(5).max(300).optional(),
    SELLER_LEGAL_IDS: z.string().trim().min(3).max(200).optional(),
    SELLER_VAT_NOTE: z.string().trim().min(3).max(200).optional(),

    /** Google Search Console "HTML tag" verification: only the content="…" value. */
    // Forgiving on purpose: the whole <meta> tag works too, and anything unusable is
    // ignored (an SEO setting must never stop the site from starting).
    GOOGLE_SITE_VERIFICATION: z.preprocess(
      (value) => (typeof value === "string" ? (value.match(/content="([^"]+)"/)?.[1] ?? value).trim() : value),
      z
        .string()
        .regex(/^[A-Za-z0-9_-]{20,100}$/)
        .optional()
        .catch(undefined),
    ),
  })
  .refine((env) => !env.SMTP_USER || env.SMTP_PASSWORD, {
    message: "SMTP_PASSWORD is required when SMTP_USER is set",
    path: ["SMTP_PASSWORD"],
  })
  .refine((env) => !env.SMTP_HOST || env.SMTP_PORT, {
    message: "SMTP_PORT is required when SMTP_HOST is set",
    path: ["SMTP_PORT"],
  });

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * True when emails can be sent (SMTP configured). It also decides whether new
 * accounts must confirm their email address and whether password reset by email
 * is offered: without email, sign-up signs in directly and the forgotten-password
 * page sends customers to support.
 */
export function emailDeliveryEnabled(env: Pick<ServerEnv, "SMTP_HOST">): boolean {
  return Boolean(env.SMTP_HOST);
}

export class EnvValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid environment configuration:\n${issues.map((issue) => `  • ${issue}`).join("\n")}\nSee .env.example.`);
    this.name = "EnvValidationError";
  }
}

/** Empty strings are treated as "not set", so `FOO=` in a .env file behaves like a missing variable. */
export function normalizeEnvSource(source: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(source).map(([key, value]) => [key, value === "" ? undefined : value]));
}

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(normalizeEnvSource(source));
  if (!result.success) {
    throw new EnvValidationError(
      result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`),
    );
  }
  return result.data;
}
