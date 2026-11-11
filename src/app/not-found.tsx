import Link from "next/link";
import { NotFoundView, notFoundActionClassName } from "@/components/errors/not-found-view";
import { fontVariables } from "./fonts";
import "./globals.css";

/**
 * 404 for URLs that never reach locale routing (e.g. /missing-file.png).
 * The root layout is a pass-through, so this page renders its own <html>.
 */
export default function RootNotFound() {
  return (
    // suppressHydrationWarning: see app/[locale]/layout.tsx (browser-extension attributes).
    <html lang="en" dir="ltr" data-scroll-behavior="smooth" className={fontVariables} suppressHydrationWarning>
      <body className="min-h-dvh bg-background text-foreground antialiased" suppressHydrationWarning>
        <main id="main">
          <NotFoundView
            className="min-h-dvh"
            title="Page not found"
            description="The page you’re looking for doesn’t exist or may have moved."
            action={
              <Link href="/" className={notFoundActionClassName}>
                Back to home
              </Link>
            }
          />
        </main>
      </body>
    </html>
  );
}
