/**
 * Run with tsx by tests/e2e/global-setup.ts (the Prisma client is ESM-only).
 * Empties the test database and creates the end-to-end accounts.
 */
import { createCredentialUser } from "../../src/server/accounts/credential-user";
import { createDb } from "../../src/server/create-db";
import { seedCatalog } from "../../prisma/catalog";
import { seedDemoData } from "../../prisma/demo-data";
import { resetDatabase } from "../support/db";
import { E2E_DEMO, E2E_USERS } from "./users";

async function main() {
  const db = createDb(process.env.DATABASE_URL!);
  try {
    await resetDatabase(db);
    for (const user of Object.values(E2E_USERS)) await createCredentialUser(db, user);
    // The site is tested with the real catalogue and starter FAQ.
    await seedCatalog(db);
    // A customer with orders in every status, created through the real order flows.
    await seedDemoData(db, {
      email: E2E_DEMO.email,
      password: E2E_DEMO.password,
      currency: "EUR",
      adminEmail: E2E_USERS.admin.email,
    });
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
