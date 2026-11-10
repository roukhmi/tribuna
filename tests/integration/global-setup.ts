import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "dotenv";

/** Applies all migrations to the test database before the integration suite runs. */
export default function setup() {
  const testEnv = parse(readFileSync(path.resolve(import.meta.dirname, "../../.env.test")));
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: testEnv.DATABASE_URL },
  });
}
