import type { MetadataRoute } from "next";
import { locales, type Locale } from "@/i18n/config";
import { getPathname } from "@/i18n/navigation";
import { env } from "@/server/env";

export const dynamic = "force-dynamic";

/** Public pages. Phase 3 adds plans, about, FAQ, contact and legal pages. */
const PUBLIC_PAGES = ["/"] as const;

function absoluteUrl(href: (typeof PUBLIC_PAGES)[number], locale: Locale) {
  return `${env.APP_URL}${getPathname({ href, locale })}`.replace(/(?<=[^/])\/$/, "");
}

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.flatMap((href) =>
    locales.map((locale) => ({
      url: absoluteUrl(href, locale),
      changeFrequency: "weekly" as const,
      alternates: {
        languages: Object.fromEntries(locales.map((alternate) => [alternate, absoluteUrl(href, alternate)])),
      },
    })),
  );
}
