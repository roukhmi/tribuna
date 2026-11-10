import type { MetadataRoute } from "next";
import { locales, type Locale } from "@/i18n/config";
import { getPathname } from "@/i18n/navigation";
import { env } from "@/server/env";

export const dynamic = "force-dynamic";

/** Every public page, in every language, with hreflang alternates. */
const PUBLIC_PAGES = [
  "/",
  "/plans",
  "/about",
  "/faq",
  "/contact",
  "/legal/terms",
  "/legal/privacy",
  "/legal/refunds",
] as const;

function absoluteUrl(href: (typeof PUBLIC_PAGES)[number], locale: Locale) {
  return `${env.APP_URL}${getPathname({ href, locale })}`.replace(/(?<=[^/])\/$/, "");
}

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.flatMap((href) =>
    locales.map((locale) => ({
      url: absoluteUrl(href, locale),
      changeFrequency: href === "/plans" ? ("daily" as const) : ("weekly" as const),
      priority: href === "/" ? 1 : href === "/plans" ? 0.9 : 0.6,
      alternates: {
        languages: Object.fromEntries(locales.map((alternate) => [alternate, absoluteUrl(href, alternate)])),
      },
    })),
  );
}
