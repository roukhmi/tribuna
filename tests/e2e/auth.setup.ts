import { mkdirSync } from "node:fs";
import { request, test as setup } from "@playwright/test";
import { authStatePath, BASE_URL, signIn } from "./helpers";
import { E2E_USERS } from "./users";

/**
 * Signs each test account in once per run and saves its session cookies, so the
 * specs never sign in again (and never trip the sign-in rate limit, 5/minute).
 */
for (const role of Object.keys(E2E_USERS) as Array<keyof typeof E2E_USERS>) {
  setup(`sign in as ${role}`, async () => {
    mkdirSync("playwright/.auth", { recursive: true });
    const api = await request.newContext({ baseURL: BASE_URL });
    await signIn(api, E2E_USERS[role]);
    await api.storageState({ path: authStatePath(role) });
    await api.dispose();
  });
}
