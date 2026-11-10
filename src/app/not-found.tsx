import Link from "next/link";
import { NotFoundView, notFoundActionClassName } from "@/components/errors/not-found-view";
import "./globals.css";

/**
 * 404 for URLs that never reach locale routing (e.g. /missing-file.png).
 * The root layout is a pass-through, so this page renders its own <html>.
 */
export default function RootNotFound() {
  return (
    // suppressHydrationWarning: see app/[locale]/layout.tsx (browser-extension attributes).
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body className="min-h-dvh bg-background text-foreground antialiased" suppressHydrationWarning>
        <NotFoundView
          title="Page not found"
          description="The page you’re looking for doesn’t exist or may have moved."
          action={
            <Link href="/" className={notFoundActionClassName}>
              Back to home
            </Link>
          }
        />
      </body>
    </html>
  );
}
