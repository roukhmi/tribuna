/**
 * npm run db:seed
 *
 *  • Syncs the roles table with src/server/authz/permissions.ts.
 *  • Creates the first admin from SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD if that
 *    account does not exist yet (existing accounts are never modified).
 *
 *  • With SEED_SAMPLE_CONTENT=true (development only): example plans, labelled
 *    "Example", and starter FAQ entries (prisma/sample-content.ts).
 *
 * It never creates orders or customers, and real catalogue data is entered by an admin.
 */
import "dotenv/config";
import { createCredentialUser } from "../src/server/accounts/credential-user";
import { ROLE_DEFINITIONS, type RoleKey } from "../src/server/authz/permissions";
import { createDb } from "../src/server/create-db";
import { seedSampleContent } from "./sample-content";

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

    if (process.env.SEED_SAMPLE_CONTENT === "true") {
      await seedSampleContent(db, process.env.DEFAULT_CURRENCY || "MAD");
      console.log("✓ Example plans (labelled) and starter FAQ created");
    }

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
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
