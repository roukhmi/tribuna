import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "@/generated/prisma/client";

/**
 * Creates a Prisma client over node-postgres. Used by the app (src/server/db.ts),
 * the seed script and integration tests. Not marked server-only for that reason.
 */
export function createDb(connectionString: string) {
  // Fail fast instead of hanging when the database is unreachable, and keep few
  // connections per server instance (hosted databases such as Supabase cap them).
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5_000, max: 5 }),
  });
}

export type Db = ReturnType<typeof createDb>;
export type DbTransaction = Prisma.TransactionClient;
/** Anything that can run queries: the client itself or an interactive transaction. */
export type DbClient = Db | DbTransaction;
