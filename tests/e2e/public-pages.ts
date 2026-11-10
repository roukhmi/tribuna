/** Public pages and URL helper shared by the end-to-end specs. */
export const PUBLIC_PAGES = [
  "/",
  "/plans",
  "/about",
  "/faq",
  "/contact",
  "/legal/terms",
  "/legal/privacy",
  "/legal/refunds",
] as const;

/** "/" + "" → "/", "/plans" + "/fr" → "/fr/plans". */
export const localized = (prefix: string, path: string) => (path === "/" ? prefix || "/" : `${prefix}${path}`);
