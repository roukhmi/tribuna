import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { z } from "zod";
import { locales } from "@/i18n/config";
import { brand } from "@/config/brand";
import { DEFAULT_ROLE_KEY } from "./authz/permissions";
import { db } from "./db";
import { runAfterResponse } from "./defer";
import { sendAccountExistsEmail, sendPasswordResetEmail, sendVerificationEmail } from "./email/auth-emails";
import { env } from "./env";
import { emailDeliveryEnabled } from "./env-schema";

/** Cookie prefix — deliberately neutral (no brand, no hint of roles). */
export const AUTH_COOKIE_PREFIX = "sp";

/**
 * With an email service, new accounts confirm their address before signing in.
 * Without one (SMTP_HOST unset), sign-up signs in directly, and customers who
 * forget their password contact support (staff set a new one).
 */
const withEmail = emailDeliveryEnabled(env);

export const auth = betterAuth({
  appName: brand.name,
  baseURL: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.APP_URL],
  database: prismaAdapter(db, { provider: "postgresql" }),

  user: {
    // `input: false` means Better Auth's public endpoints (sign-up, update-user)
    // can never set these: role changes happen only through audited admin actions,
    // the phone number through a validated server action. The preferred language
    // may be set at sign-up (so the confirmation email is already in it), but only
    // to one of the site's languages.
    additionalFields: {
      roleKey: { type: "string", required: false, defaultValue: DEFAULT_ROLE_KEY, input: false },
      locale: {
        type: "string",
        required: false,
        defaultValue: "en",
        input: true,
        validator: { input: z.enum(locales) },
      },
      phone: { type: "string", required: false, input: false },
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: withEmail,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      runAfterResponse("auth.email.reset_password", () => sendPasswordResetEmail(user, url));
    },
    // Sign-up answers the same way for new and existing addresses (no account
    // enumeration); the owner of an existing account is told by email instead.
    onExistingUserSignUp: async ({ user }) => {
      runAfterResponse("auth.email.account_exists", () => sendAccountExistsEmail(user));
    },
  },

  emailVerification: {
    sendOnSignUp: withEmail,
    // Signing in before confirming sends a fresh link (the old one may have expired).
    sendOnSignIn: withEmail,
    autoSignInAfterVerification: true,
    expiresIn: 60 * 60 * 24,
    sendVerificationEmail: async ({ user, url }) => {
      runAfterResponse("auth.email.verify", () => sendVerificationEmail(user, url));
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refreshed at most once a day
  },

  // Applies to requests to /api/auth/*. Server actions call auth.api directly,
  // which bypasses this limiter, so they apply their own (src/features/auth/rate-limits.ts).
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 600, max: 5 },
      "/request-password-reset": { window: 600, max: 3 },
      "/send-verification-email": { window: 600, max: 3 },
      "/reset-password": { window: 600, max: 5 },
    },
  },

  advanced: {
    cookiePrefix: AUTH_COOKIE_PREFIX,
    useSecureCookies: env.APP_URL.startsWith("https://"),
  },

  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
