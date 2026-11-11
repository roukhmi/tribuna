import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import type { Locale } from "@/i18n/config";
import { redirect } from "@/i18n/navigation";
import { auth } from "./auth";

/** The signed-in visitor's session for this request (one database lookup per request). */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

export type CustomerSession = NonNullable<Awaited<ReturnType<typeof getSession>>>;

/**
 * Pages of the customer area call this first: without a valid session the visitor
 * is sent to sign-in and brought back to `next` afterwards.
 */
export async function requireSession(locale: Locale, next: string): Promise<CustomerSession> {
  const session = await getSession();
  if (!session) return redirect({ href: { pathname: "/sign-in", query: { next } }, locale });
  return session;
}
