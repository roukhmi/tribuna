/** Public navigation. Labels come from messages (Nav.<key>). */
export const MAIN_NAV = [
  { key: "plans", href: "/plans" },
  { key: "howItWorks", href: { pathname: "/", hash: "how-it-works" } },
  { key: "faq", href: "/faq" },
  { key: "about", href: "/about" },
  { key: "contact", href: "/contact" },
] as const;

export type MainNavItem = (typeof MAIN_NAV)[number];

export const LEGAL_DOCUMENTS = ["terms", "privacy", "refunds"] as const;
export type LegalDocument = (typeof LEGAL_DOCUMENTS)[number];

export function isLegalDocument(value: string): value is LegalDocument {
  return (LEGAL_DOCUMENTS as readonly string[]).includes(value);
}
