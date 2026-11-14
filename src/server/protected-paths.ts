import { defaultLocale, locales } from "@/i18n/config";

/**
 * Pages that need a signed-in customer. Pure helper (unit-tested), used by the
 * proxy for the fast path: no session cookie at all → straight to sign-in, with
 * the page to come back to. Pages still verify the session themselves.
 */
const PROTECTED = /^\/(account|checkout)(?:\/|$)/;
const CHECKOUT = /^\/checkout(?:\/|$)/;

/**
 * The sign-in URL (path + query) for a protected page, or null when the page is public.
 * While no payment method is set up (`checkoutOpen: false`), checkout only says that
 * ordering opens soon, so visitors see it without signing in.
 */
export function signInRedirectFor(
  pathname: string,
  search: string,
  { checkoutOpen = true }: { checkoutOpen?: boolean } = {},
): string | null {
  const segments = pathname.split("/");
  const maybeLocale = segments[1] ?? "";
  const hasPrefix = (locales as readonly string[]).includes(maybeLocale) && maybeLocale !== defaultLocale;
  const path = hasPrefix ? `/${segments.slice(2).join("/")}` : pathname;
  if (!PROTECTED.test(path) || (!checkoutOpen && CHECKOUT.test(path))) return null;

  const prefix = hasPrefix ? `/${maybeLocale}` : "";
  const next = `${path}${search}`;
  return `${prefix}/sign-in?${new URLSearchParams({ next }).toString()}`;
}
