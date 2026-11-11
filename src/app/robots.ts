import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { env } from "@/server/env";

export const dynamic = "force-dynamic";

// Private customer areas are excluded. The admin area is deliberately NOT listed:
// naming it here would reveal it (it is noindex and unreachable for non-staff anyway).
const PRIVATE_PATHS = ["/account", "/checkout", "/reset-password", "/verify-email"];

export default function robots(): MetadataRoute.Robots {
  const disallow = [
    "/api/",
    ...PRIVATE_PATHS,
    ...locales.flatMap((locale) => PRIVATE_PATHS.map((path) => `/${locale}${path}`)),
  ];
  return {
    rules: [{ userAgent: "*", allow: "/", disallow }],
    sitemap: `${env.APP_URL}/sitemap.xml`,
  };
}
