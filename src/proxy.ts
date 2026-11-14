import { getSessionCookie } from "better-auth/cookies";
import createIntlMiddleware from "next-intl/middleware";
import { NextRequest, NextResponse } from "next/server";
import { getPaymentRegistry } from "@/features/payments/server";
import { routing } from "@/i18n/routing";
import { toInternalAdminPath } from "@/server/admin/paths";
import { AUTH_COOKIE_PREFIX } from "@/server/auth";
import { resolveStaffFromHeaders } from "@/server/authz/staff";
import { env } from "@/server/env";
import { signInRedirectFor } from "@/server/protected-paths";
import { buildContentSecurityPolicy, createNonce } from "@/server/security/csp";

const handleI18nRouting = createIntlMiddleware(routing);

/**
 * Runs before every page request:
 *  1. Builds this request's Content-Security-Policy with a fresh nonce.
 *  2. Serves the admin area — only at the secret ADMIN_PATH and only for staff
 *     sessions. For everyone else that URL (and /admin) is just an unknown page
 *     and gets the site's normal 404, so the admin area cannot be discovered.
 *  3. Sends visitors without a session cookie from the customer area and checkout
 *     to sign-in (and back afterwards).
 *  4. Applies locale routing (/, /fr, /es) for everything else.
 *
 * This is not the security boundary — admin layouts and every admin action
 * re-check the session and permissions on the server.
 */
export async function proxy(request: NextRequest) {
  const nonce = createNonce();
  const csp = buildContentSecurityPolicy({
    nonce,
    isDev: process.env.NODE_ENV === "development",
    upgradeInsecureRequests: env.APP_URL.startsWith("https://"),
    formActionOrigins: getPaymentRegistry().formActionOrigins(),
  });

  // Next.js reads the nonce from the request's CSP header and adds it to its scripts.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  const internalAdminPath = toInternalAdminPath(request.nextUrl.pathname, env.ADMIN_PATH);
  if (internalAdminPath && (await resolveStaffFromHeaders(request.headers))) {
    const url = request.nextUrl.clone();
    url.pathname = internalAdminPath;
    const response = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    response.headers.set("Content-Security-Policy", csp);
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const signIn = signInRedirectFor(request.nextUrl.pathname, request.nextUrl.search, {
    checkoutOpen: getPaymentRegistry().list().length > 0,
  });
  if (signIn && !getSessionCookie(request.headers, { cookiePrefix: AUTH_COOKIE_PREFIX })) {
    const redirect = NextResponse.redirect(new URL(signIn, request.url));
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  }

  const response = handleI18nRouting(new NextRequest(request, { headers: requestHeaders }));
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  // Every page request; not API routes, Next.js internals, generated social images
  // (served without a file extension) or files with an extension.
  matcher: ["/((?!api|_next|_vercel|opengraph-image|twitter-image|.*\\..*).*)"],
};
