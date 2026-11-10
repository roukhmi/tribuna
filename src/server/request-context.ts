import type { RequestContext } from "./audit";

/**
 * Client IP and user agent for audit logs. The first x-forwarded-for hop is the
 * client when the app runs behind the hosting provider's proxy (Vercel, Netlify,
 * a reverse proxy you control). Never use it for authorization decisions.
 */
export function requestContextFrom(headers: Headers): RequestContext {
  const forwardedFor = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return {
    ipAddress: forwardedFor || headers.get("x-real-ip") || null,
    userAgent: headers.get("user-agent"),
  };
}
