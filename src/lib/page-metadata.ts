import type { Metadata } from "next";
import { brand } from "@/config/brand";
import { defaultLocale, localeSettings, locales, type Locale } from "@/i18n/config";
import { getPathname } from "@/i18n/navigation";

type PageHref = Parameters<typeof getPathname>[0]["href"];

/**
 * Per-page metadata: title, description, canonical URL and hreflang alternates
 * for every language (relative URLs resolve against metadataBase from the layout).
 */
export function pageMetadata({
  locale,
  href,
  title,
  description,
}: {
  locale: Locale;
  href: PageHref;
  title?: string;
  description: string;
}): Metadata {
  const url = (target: Locale) => getPathname({ href, locale: target });
  return {
    ...(title ? { title } : {}),
    description,
    alternates: {
      canonical: url(locale),
      languages: {
        ...Object.fromEntries(locales.map((target) => [target, url(target)])),
        "x-default": url(defaultLocale),
      },
    },
    // A page-level openGraph object replaces the inherited one, including the
    // generated image (src/app/opengraph-image.tsx), so the image is set again here.
    openGraph: {
      ...(title ? { title } : {}),
      description,
      url: url(locale),
      locale: localeSettings[locale].ogLocale,
      type: "website",
      images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: brand.name }],
    },
    twitter: { card: "summary_large_image" },
  };
}
