import { execSync } from "node:child_process";
import { testEnv } from "./helpers";

/** Migrates the test database and creates the test accounts. */
export default function globalSetup() {
  const env = { ...process.env, DATABASE_URL: testEnv.DATABASE_URL };
  execSync("npx prisma migrate deploy", { stdio: "inherit", env });
  execSync("npx tsx tests/e2e/seed-test-users.ts", { stdio: "inherit", env });
}
