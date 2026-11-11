import type { RateLimitRule } from "@/server/rate-limit";

/**
 * Limits for the authentication forms (server actions call Better Auth directly,
 * which skips its own HTTP rate limiter). Per IP address and, where it applies,
 * per email address, so one account cannot be attacked from many addresses and
 * one address cannot try many accounts.
 */
const minutes = (count: number) => count * 60_000;

export const AUTH_RATE_LIMITS = {
  signInPerIp: { limit: 20, windowMs: minutes(10) },
  signInPerEmail: { limit: 5, windowMs: minutes(10) },
  signUpPerIp: { limit: 5, windowMs: minutes(60) },
  forgotPerIp: { limit: 10, windowMs: minutes(60) },
  forgotPerEmail: { limit: 3, windowMs: minutes(60) },
  resetPerIp: { limit: 10, windowMs: minutes(60) },
} satisfies Record<string, RateLimitRule>;
