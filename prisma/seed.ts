/**
 * npm run db:seed
 *
 *  • Syncs the roles table with src/server/authz/permissions.ts.
 *  • Creates or updates the catalogue (the subscription, its prices) and the
 *    starter FAQ from prisma/catalog.ts.
 *  • Creates the first admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD if that
 *    account does not exist yet (existing accounts are never modified).
 *  • With SEED_DEMO_DATA=true (development only): a demo customer with orders in
 *    every status (prisma/demo-data.ts).
 */
import "dotenv/config";
import { createCredentialUser } from "../src/server/accounts/credential-user";
import { ROLE_DEFINITIONS, type RoleKey } from "../src/server/authz/permissions";
import { createDb, type Db } from "../src/server/create-db";
import { CATALOG_CURRENCY, seedCatalog } from "./catalog";
import { seedDemoData } from "./demo-data";

async function seedAdmin(db: Db) {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("• SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD not set — no admin account created.");
    return;
  }
  if (password.length < 12) throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters");

  const existing = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    console.log(`• Admin account ${email} already exists — left unchanged.`);
    return;
  }
  await createCredentialUser(db, {
    name: process.env.SEED_ADMIN_NAME?.trim() || "Admin",
    email,
    password,
    roleKey: "admin",
  });
  console.log(`✓ Admin account created: ${email}`);
}

async function main() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is not set");
  const db = createDb(databaseUrl);

  try {
    for (const [key, role] of Object.entries(ROLE_DEFINITIONS) as Array<
      [RoleKey, (typeof ROLE_DEFINITIONS)[RoleKey]]
    >) {
      const data = {
        name: role.name,
        description: role.description,
        isStaff: role.isStaff,
        permissions: [...role.permissions],
      };
      await db.role.upsert({ where: { key }, create: { key, ...data }, update: data });
    }
    console.log(`✓ Roles synced: ${Object.keys(ROLE_DEFINITIONS).join(", ")}`);

    await seedCatalog(db);
    console.log(`✓ Catalogue and starter FAQ up to date (prices in ${CATALOG_CURRENCY})`);
    const currency = process.env.DEFAULT_CURRENCY || "EUR";
    if (currency !== CATALOG_CURRENCY) {
      console.warn(
        `! DEFAULT_CURRENCY is ${currency} but the catalogue prices are in ${CATALOG_CURRENCY}: no price will be shown.`,
      );
    }

    await seedAdmin(db);

    if (process.env.SEED_DEMO_DATA === "true") {
      if (process.env.NODE_ENV === "production") throw new Error("SEED_DEMO_DATA is for development only");
      const password = process.env.SEED_DEMO_PASSWORD;
      if (!password || password.length < 12) throw new Error("SEED_DEMO_PASSWORD must be set (at least 12 characters)");
      console.log(
        await seedDemoData(db, {
          email: process.env.SEED_DEMO_EMAIL || "demo@example.local",
          password,
          currency,
          adminEmail: process.env.SEED_ADMIN_EMAIL,
        }),
      );
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
