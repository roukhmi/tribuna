import "server-only";
import { createDb, type Db } from "./create-db";
import { env } from "./env";

// Reuse one client across hot reloads in development.
const globalForDb = globalThis as typeof globalThis & { __appDb?: Db };

export const db: Db = globalForDb.__appDb ?? createDb(env.DATABASE_URL);

if (env.NODE_ENV !== "production") {
  globalForDb.__appDb = db;
}
