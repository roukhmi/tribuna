import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { parseThemePreference, THEME_COOKIE, themeClassName } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { getStaffContext } from "@/server/authz/staff";
import { fontVariables } from "../fonts";
import "../globals.css";

/**
 * Staff area (English only). Reached exclusively through the secret ADMIN_PATH,
 * which src/proxy.ts rewrites to /admin for staff sessions.
 *
 * This layout is the authoritative page guard: anyone who is not signed-in staff
 * gets the generic 404 — even if the proxy were bypassed. Server actions in the
 * admin area must still call requireStaffPermission() themselves.
 */
export async function generateMetadata(): Promise<Metadata> {
  const staff = await getStaffContext();
  if (!staff) return {};
  return {
    title: { default: `Admin · ${brand.name}`, template: `%s · Admin · ${brand.name}` },
    robots: { index: false, follow: false, nocache: true },
  };
}

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await headers(); // per-request rendering for the CSP nonce
  const staff = await getStaffContext();
  if (!staff) notFound();
  const theme = parseThemePreference((await cookies()).get(THEME_COOKIE)?.value);

  // suppressHydrationWarning: see app/[locale]/layout.tsx (browser-extension attributes).
  return (
    <html
      lang="en"
      dir="ltr"
      data-scroll-behavior="smooth"
      className={cn(fontVariables, themeClassName(theme))}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-background text-foreground antialiased" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
