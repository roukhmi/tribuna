/**
 * npm run deploy:admin -- "Your Name" you@example.com "a-long-password"
 *
 * Prints the SQL that creates an admin account (email already confirmed), to paste
 * into the Supabase SQL editor after deploy/schema.sql. The password is hashed
 * here with the same algorithm as sign-in (scrypt); it never appears in the SQL.
 * Nothing is sent anywhere and nothing is written to disk.
 */
import { randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";

const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;

async function main() {
  const [name, rawEmail, password] = process.argv.slice(2);
  if (!name || !rawEmail || !password) {
    console.error('Usage: npm run deploy:admin -- "Your Name" you@example.com "a-long-password"');
    process.exit(1);
  }
  const email = rawEmail.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    console.error("That email address does not look valid.");
    process.exit(1);
  }
  if (password.length < 12) {
    console.error("Use a password of at least 12 characters for an admin account.");
    process.exit(1);
  }

  const userId = randomUUID();
  const hash = await hashPassword(password);
  console.log(`-- Admin account for ${email} (paste into Supabase → SQL Editor → Run)
BEGIN;
INSERT INTO "users" ("id", "name", "email", "emailVerified", "roleKey", "locale", "updatedAt")
VALUES (${quote(userId)}, ${quote(name)}, ${quote(email)}, true, 'admin', 'en', now());
INSERT INTO "accounts" ("id", "accountId", "providerId", "userId", "password", "updatedAt")
VALUES (${quote(randomUUID())}, ${quote(userId)}, 'credential', ${quote(userId)}, ${quote(hash)}, now());
COMMIT;`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
