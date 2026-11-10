"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

/** Shown when a page fails unexpectedly. The header, footer and navigation keep working. */
export default function LocaleError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const t = useTranslations("Errors");
  return (
    <section className="page-container flex min-h-[60vh] flex-col items-center justify-center gap-4 py-20 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="max-w-md text-lg text-muted-foreground">{t("description")}</p>
      <Button size="lg" onClick={reset} className="mt-2">
        <RotateCcw aria-hidden="true" />
        {t("retry")}
      </Button>
    </section>
  );
}
