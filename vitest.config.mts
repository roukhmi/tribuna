import { readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "dotenv";
import { defineConfig } from "vitest/config";

const root = import.meta.dirname;
const testEnv = parse(readFileSync(path.join(root, ".env.test")));

export default defineConfig({
  resolve: {
    alias: {
      "@": path.join(root, "src"),
      // Next.js swaps `server-only` for an empty module on the server; do the same in tests.
      "server-only": path.join(root, "tests/support/server-only.ts"),
    },
  },
  test: {
    env: testEnv,
    // next-intl's ESM build imports "next/server" without an extension, which only
    // bundlers resolve; let Vite process it instead of Node's native loader.
    server: { deps: { inline: ["next-intl"] } },
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
          environment: "node",
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          environment: "node",
          globalSetup: ["tests/integration/global-setup.ts"],
          // One database: run files one after another.
          fileParallelism: false,
          hookTimeout: 60_000,
          testTimeout: 30_000,
        },
      },
    ],
  },
});
