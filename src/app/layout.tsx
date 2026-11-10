import type { ReactNode } from "react";

/**
 * Pass-through root layout. Each root segment renders its own <html>:
 *  • app/[locale]/layout.tsx — the public site (lang + dir per locale)
 *  • app/admin/layout.tsx    — the staff area (served only at the secret path)
 * It exists because app/not-found.tsx needs a parent layout.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
