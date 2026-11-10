import { readFileSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import { parse } from "dotenv";

const testEnv = parse(readFileSync(path.join(__dirname, ".env.test")));
const PORT = 3100;

/**
 * End-to-end tests against a production build (`npm run build` first) started on
 * port 3100 with the test environment and the test database.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30_000,
  reporter: [["list"]],
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx next start --port ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { ...testEnv, NODE_ENV: "production" },
  },
  projects: [
    // Signs the test accounts in once and saves their sessions (playwright/.auth).
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    { name: "chromium", use: { ...devices["Desktop Chrome"] }, dependencies: ["setup"] },
  ],
});
