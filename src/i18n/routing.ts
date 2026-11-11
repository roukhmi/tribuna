import { defineRouting } from "next-intl/routing";
import { defaultLocale, locales } from "./config";

/**
 * URL strategy: English has no prefix (/plans), French and Spanish do (/fr/plans,
 * /es/plans). First visits are matched to the browser language; the visitor's
 * explicit choice is remembered in a cookie.
 */
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "as-needed",
});
