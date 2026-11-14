/**
 * npm run deploy:password -- customer@example.com "the-new-password"
 *
 * For sites running without an email service: a customer who forgot their
 * password contacts support, and staff set a new one. This prints the SQL to paste
 * into the Supabase SQL editor. It replaces the password (hashed here with the
 * same algorithm as sign-in, so the password itself never appears in the SQL)
 * and signs the account out everywhere. Nothing is sent and nothing is written.
 */
import { hashPassword } from "better-auth/crypto";

const quote = (value: string) => `'${value.replaceAll("'", "''")}'`;

async function main() {
  const [rawEmail, password] = process.argv.slice(2);
  if (!rawEmail || !password) {
    console.error('Usage: npm run deploy:password -- customer@example.com "the-new-password"');
    process.exit(1);
  }
  const email = rawEmail.trim().toLowerCase();
  if (password.length < 10) {
    console.error("Passwords have at least 10 characters.");
    process.exit(1);
  }

  const hash = await hashPassword(password);
  const user = `(SELECT "id" FROM "users" WHERE "email" = ${quote(email)})`;
  console.log(`-- New password for ${email} (paste into Supabase → SQL Editor → Run)
BEGIN;
UPDATE "accounts" SET "password" = ${quote(hash)}, "updatedAt" = now()
WHERE "providerId" = 'credential' AND "userId" = ${user};
DELETE FROM "sessions" WHERE "userId" = ${user};
-- The account counts as confirmed from now on (support checked who is asking).
UPDATE "users" SET "emailVerified" = true, "updatedAt" = now() WHERE "email" = ${quote(email)};
COMMIT;`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
