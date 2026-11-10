import { randomUUID } from "node:crypto";
import type { DbClient } from "./create-db";

export type RateLimitRule = { limit: number; windowMs: number };
export type RateLimitResult = { allowed: boolean; remaining: number; retryAfterMs: number };

/**
 * Fixed-window limiter stored in Postgres (works on serverless, no Redis).
 * One atomic UPSERT per call: concurrent requests cannot both slip through.
 * Keys are prefixed "app:" so they never collide with Better Auth's entries in
 * the same table; for these keys `lastRequest` holds the window start.
 */
export async function consumeRateLimit(db: DbClient, key: string, rule: RateLimitRule): Promise<RateLimitResult> {
  const now = Date.now();
  const windowStartedBefore = now - rule.windowMs;
  const fullKey = `app:${key}`;

  const rows = await db.$queryRaw<Array<{ count: number; lastRequest: bigint }>>`
    INSERT INTO "rate_limits" ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${fullKey}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "rate_limits"."lastRequest" <= ${windowStartedBefore} THEN 1 ELSE "rate_limits"."count" + 1 END,
      "lastRequest" = CASE WHEN "rate_limits"."lastRequest" <= ${windowStartedBefore} THEN ${now} ELSE "rate_limits"."lastRequest" END
    RETURNING "count", "lastRequest"`;

  const row = rows[0]!;
  const count = Number(row.count);
  const windowStart = Number(row.lastRequest);
  return {
    allowed: count <= rule.limit,
    remaining: Math.max(0, rule.limit - count),
    retryAfterMs: count <= rule.limit ? 0 : Math.max(0, windowStart + rule.windowMs - now),
  };
}
