/** Header navigation (kept short so it never wraps). "About us" lives in the footer. Labels: messages Nav.<key>. */
export const MAIN_NAV = [
  { key: "plans", href: "/plans" },
  { key: "howItWorks", href: { pathname: "/", hash: "how-it-works" } },
  { key: "faq", href: "/faq" },
  { key: "contact", href: "/contact" },
] as const;

/** The phone menu has room for every page. */
export const MOBILE_NAV = [...MAIN_NAV, { key: "about", href: "/about" }] as const;

export type MainNavItem = (typeof MOBILE_NAV)[number];

export const LEGAL_DOCUMENTS = ["terms", "privacy", "refunds"] as const;
export type LegalDocument = (typeof LEGAL_DOCUMENTS)[number];

export function isLegalDocument(value: string): value is LegalDocument {
  return (LEGAL_DOCUMENTS as readonly string[]).includes(value);
}
