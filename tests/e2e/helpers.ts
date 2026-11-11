import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, request, type APIRequestContext } from "@playwright/test";
import { parse } from "dotenv";
import type { E2E_USERS } from "./users";

export const testEnv = parse(readFileSync(path.resolve(__dirname, "../../.env.test")));
export const BASE_URL = "http://localhost:3100";
export const ADMIN_PATH = testEnv.ADMIN_PATH!;

export type E2ERole = keyof typeof E2E_USERS | "demo";
type Credentials = { email: string; password: string };

/** Saved session of each test account (written by auth.setup.ts). */
export const authStatePath = (role: E2ERole) => `playwright/.auth/${role}.json`;

export async function signIn(api: APIRequestContext, credentials: Credentials) {
  const response = await api.post("/api/auth/sign-in/email", {
    data: credentials,
    headers: { origin: BASE_URL },
  });
  expect(response.status(), await response.text()).toBe(200);
}

/** An HTTP client with its own cookie jar: anonymous, or signed in with a saved session. */
export function client(role?: E2ERole): Promise<APIRequestContext> {
  return request.newContext({ baseURL: BASE_URL, storageState: role ? authStatePath(role) : undefined });
}

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

/**
 * What a visitor actually sees: the page title and the visible text of <main>.
 * Excludes per-request noise (nonces, RSC payload), so two 404 responses can be
 * compared for being indistinguishable.
 */
export function visibleSignature(html: string) {
  return {
    title: html.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? null,
    main: text(html.match(/<main[\s\S]*?<\/main>/)?.[0] ?? ""),
  };
}
