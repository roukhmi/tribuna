import { mkdirSync } from "node:fs";
import { request, test as setup } from "@playwright/test";
import { authStatePath, BASE_URL, signIn } from "./helpers";
import { E2E_DEMO, E2E_USERS } from "./users";

/**
 * Signs each test account in once per run and saves its session cookies, so the
 * specs never sign in again (and never trip the sign-in rate limit, 5/minute).
 */
const ACCOUNTS = { ...E2E_USERS, demo: E2E_DEMO };

for (const role of Object.keys(ACCOUNTS) as Array<keyof typeof ACCOUNTS>) {
  setup(`sign in as ${role}`, async () => {
    mkdirSync("playwright/.auth", { recursive: true });
    const api = await request.newContext({ baseURL: BASE_URL });
    await signIn(api, ACCOUNTS[role]);
    await api.storageState({ path: authStatePath(role) });
    await api.dispose();
  });
}
