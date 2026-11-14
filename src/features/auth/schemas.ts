import { z } from "zod";

/**
 * Validation for the sign-in, sign-up and password forms. Pure module (unit-tested).
 * Better Auth validates again on its side; these rules give friendly messages first.
 */
export const PASSWORD_LENGTH = { min: 10, max: 128 } as const;

const email = z.string().trim().toLowerCase().pipe(z.email());
const newPassword = z.string().min(PASSWORD_LENGTH.min).max(PASSWORD_LENGTH.max);

export const signInSchema = z.object({
  email,
  password: z.string().min(1).max(PASSWORD_LENGTH.max),
});

export const signUpSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  password: newPassword,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1).max(512),
    password: newPassword,
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, { path: ["confirm"], message: "mismatch" });

export type AuthField = "name" | "email" | "password" | "confirm";

/** Keys of the Auth.errors messages. */
export type AuthErrorKey =
  | "name"
  | "email"
  | "password"
  | "passwordLength"
  | "passwordMismatch"
  | "invalidCredentials"
  | "emailNotVerified"
  | "rateLimited"
  | "invalidLink"
  | "emailTaken"
  | "failed";

/** The first problem of each field, as a message key. */
export function authFieldErrors(error: z.ZodError): Partial<Record<AuthField, AuthErrorKey>> {
  const errors: Partial<Record<AuthField, AuthErrorKey>> = {};
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (field !== "name" && field !== "email" && field !== "password" && field !== "confirm") continue;
    if (errors[field]) continue;
    if (field === "password") {
      const empty = issue.code === "too_small" && issue.minimum === 1;
      errors.password = empty ? "password" : "passwordLength";
    } else if (field === "confirm") {
      errors.confirm = "passwordMismatch";
    } else {
      errors[field] = field;
    }
  }
  return errors;
}

/**
 * Where to go after signing in. Only the customer area and checkout are allowed,
 * as same-site paths without a language prefix ("/checkout?duration=12"), so the
 * parameter can never send anyone to another site or reveal another page.
 */
const NEXT_PATH = /^\/(account|checkout)(?:[/?#]|$)/;

export function safeNextPath(value: unknown, fallback = "/account"): string {
  if (typeof value !== "string" || value.length > 300) return fallback;
  if (value.startsWith("//") || value.includes("\\") || !NEXT_PATH.test(value)) return fallback;
  return value;
}
