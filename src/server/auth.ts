import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { brand } from "@/config/brand";
import { DEFAULT_ROLE_KEY } from "./authz/permissions";
import { db } from "./db";
import { runAfterResponse } from "./defer";
import { sendPasswordResetEmail, sendVerificationEmail } from "./email/auth-emails";
import { env } from "./env";

/** Cookie prefix — deliberately neutral (no brand, no hint of roles). */
export const AUTH_COOKIE_PREFIX = "sp";

export const auth = betterAuth({
  appName: brand.name,
  baseURL: env.APP_URL,
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.APP_URL],
  database: prismaAdapter(db, { provider: "postgresql" }),

  user: {
    // `input: false` means Better Auth's public endpoints (sign-up, update-user)
    // can never set these. Role changes happen only through audited admin actions;
    // locale and phone through validated server actions.
    additionalFields: {
      roleKey: { type: "string", required: false, defaultValue: DEFAULT_ROLE_KEY, input: false },
      locale: { type: "string", required: false, defaultValue: "en", input: false },
      phone: { type: "string", required: false, input: false },
    },
  },

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      runAfterResponse("auth.email.reset_password", () => sendPasswordResetEmail(user, url));
    },
  },

  emailVerification: {
    sendOnSignUp: true,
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
