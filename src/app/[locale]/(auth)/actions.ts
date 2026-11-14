"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { AUTH_RATE_LIMITS } from "@/features/auth/rate-limits";
import {
  authFieldErrors,
  forgotPasswordSchema,
  resetPasswordSchema,
  safeNextPath,
  signInSchema,
  signUpSchema,
  type AuthErrorKey,
  type AuthField,
} from "@/features/auth/schemas";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";
import { getPathname, redirect } from "@/i18n/navigation";
import { auth } from "@/server/auth";
import { env } from "@/server/env";
import { emailDeliveryEnabled } from "@/server/env-schema";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { consumeRateLimit } from "@/server/rate-limit";
import { requestContextFrom } from "@/server/request-context";

/**
 * Server actions behind the sign-in, sign-up and password forms. They work
 * without JavaScript, validate with Zod, apply their own rate limits, and call
 * Better Auth on the server (session cookies are set by its nextCookies plugin).
 */
export type AuthFormState =
  | { status: "idle" }
  | { status: "invalid"; fieldErrors: Partial<Record<AuthField, AuthErrorKey>>; values: FormValues }
  | { status: "error"; error: AuthErrorKey; values: FormValues }
  | { status: "sent"; email: string };

type FormValues = { name?: string; email?: string };

const text = (formData: FormData, name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

function formLocale(formData: FormData): Locale {
  const value = formData.get("locale");
  return isLocale(value) ? value : defaultLocale;
}

function errorCode(error: unknown): string | undefined {
  return error instanceof APIError ? (error.body?.code as string | undefined) : undefined;
}

async function limited(rules: Array<[string, (typeof AUTH_RATE_LIMITS)[keyof typeof AUTH_RATE_LIMITS]]>) {
  const results = await Promise.all(rules.map(([key, rule]) => consumeRateLimit(db, key, rule)));
  return results.some((result) => !result.allowed);
}

/** Where the confirmation link brings the customer back (it shows errors, or opens the account). */
const verifyEmailPath = (locale: Locale) => getPathname({ href: "/verify-email", locale });

export async function signInAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = formLocale(formData);
  const values = { email: text(formData, "email") };
  const parsed = signInSchema.safeParse({ email: values.email, password: text(formData, "password") });
  if (!parsed.success) return { status: "invalid", fieldErrors: authFieldErrors(parsed.error), values };

  const requestHeaders = await headers();
  const ip = requestContextFrom(requestHeaders).ipAddress ?? "unknown";
  if (
    await limited([
      [`auth:sign-in:ip:${ip}`, AUTH_RATE_LIMITS.signInPerIp],
      [`auth:sign-in:email:${parsed.data.email}`, AUTH_RATE_LIMITS.signInPerEmail],
    ])
  ) {
    return { status: "error", error: "rateLimited", values };
  }

  try {
    await auth.api.signInEmail({
      body: { email: parsed.data.email, password: parsed.data.password, callbackURL: verifyEmailPath(locale) },
      headers: requestHeaders,
    });
  } catch (error) {
    const code = errorCode(error);
    if (code === "INVALID_EMAIL_OR_PASSWORD") return { status: "error", error: "invalidCredentials", values };
    if (code === "EMAIL_NOT_VERIFIED") return { status: "error", error: "emailNotVerified", values };
    logger.error("auth.sign_in.failed", { error });
    return { status: "error", error: "failed", values };
  }
  return redirect({ href: safeNextPath(formData.get("next")), locale });
}

export async function signUpAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = formLocale(formData);
  const values = { name: text(formData, "name"), email: text(formData, "email") };
  const parsed = signUpSchema.safeParse({ ...values, password: text(formData, "password") });
  if (!parsed.success) return { status: "invalid", fieldErrors: authFieldErrors(parsed.error), values };

  const requestHeaders = await headers();
  const ip = requestContextFrom(requestHeaders).ipAddress ?? "unknown";
  if (await limited([[`auth:sign-up:ip:${ip}`, AUTH_RATE_LIMITS.signUpPerIp]])) {
    return { status: "error", error: "rateLimited", values };
  }

  const withEmail = emailDeliveryEnabled(env);
  try {
    // With email: same answer for new and already-registered addresses (see
    // onExistingUserSignUp). Without email: the account is created and signed in.
    await auth.api.signUpEmail({
      body: { ...parsed.data, locale, callbackURL: verifyEmailPath(locale) },
      headers: requestHeaders,
    });
  } catch (error) {
    const code = errorCode(error);
    if (code === "USER_ALREADY_EXISTS" || code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
      return { status: "error", error: "emailTaken", values };
    }
    logger.error("auth.sign_up.failed", { error, code });
    return { status: "error", error: "failed", values };
  }
  if (!withEmail) return redirect({ href: { pathname: "/account", query: { welcome: "1" } }, locale });
  return { status: "sent", email: parsed.data.email };
}

export async function forgotPasswordAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = formLocale(formData);
  const values = { email: text(formData, "email") };
  const parsed = forgotPasswordSchema.safeParse(values);
  if (!parsed.success) return { status: "invalid", fieldErrors: authFieldErrors(parsed.error), values };

  const requestHeaders = await headers();
  const ip = requestContextFrom(requestHeaders).ipAddress ?? "unknown";
  if (
    await limited([
      [`auth:forgot:ip:${ip}`, AUTH_RATE_LIMITS.forgotPerIp],
      [`auth:forgot:email:${parsed.data.email}`, AUTH_RATE_LIMITS.forgotPerEmail],
    ])
  ) {
    return { status: "error", error: "rateLimited", values };
  }

  try {
    // Answers the same whether or not an account uses this address.
    await auth.api.requestPasswordReset({
      body: { email: parsed.data.email, redirectTo: getPathname({ href: "/reset-password", locale }) },
      headers: requestHeaders,
    });
  } catch (error) {
    logger.error("auth.forgot_password.failed", { error, code: errorCode(error) });
    return { status: "error", error: "failed", values };
  }
  return { status: "sent", email: parsed.data.email };
}

export async function resetPasswordAction(_previous: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const locale = formLocale(formData);
  const parsed = resetPasswordSchema.safeParse({
    token: text(formData, "token"),
    password: text(formData, "password"),
    confirm: text(formData, "confirm"),
  });
  if (!parsed.success) {
    const fieldErrors = authFieldErrors(parsed.error);
    // A missing token is not something the customer can fix in the form.
    if (parsed.error.issues.some((issue) => issue.path[0] === "token")) {
      return { status: "error", error: "invalidLink", values: {} };
    }
    return { status: "invalid", fieldErrors, values: {} };
  }

  const requestHeaders = await headers();
  const ip = requestContextFrom(requestHeaders).ipAddress ?? "unknown";
  if (await limited([[`auth:reset:ip:${ip}`, AUTH_RATE_LIMITS.resetPerIp]])) {
    return { status: "error", error: "rateLimited", values: {} };
  }

  try {
    await auth.api.resetPassword({
      body: { newPassword: parsed.data.password, token: parsed.data.token },
      headers: requestHeaders,
    });
  } catch (error) {
    if (errorCode(error) === "INVALID_TOKEN") return { status: "error", error: "invalidLink", values: {} };
    logger.error("auth.reset_password.failed", { error });
    return { status: "error", error: "failed", values: {} };
  }
  return redirect({ href: { pathname: "/sign-in", query: { reset: "1" } }, locale });
}

export async function signOutAction(formData: FormData): Promise<void> {
  const locale = formLocale(formData);
  try {
    await auth.api.signOut({ headers: await headers() });
  } catch (error) {
    logger.warn("auth.sign_out.failed", { error });
  }
  redirect({ href: "/", locale });
}
