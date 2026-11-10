import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/**
 * Duration choice as plain links (?duration=12): works without JavaScript, can be
 * shared, and keeps the page server-rendered.
 */
export function DurationSelector({ durations, selected }: { durations: readonly number[]; selected: number }) {
  const t = useTranslations("Plans");

  return (
    <nav aria-label={t("duration")}>
      <ul className="inline-flex max-w-full flex-wrap justify-center gap-1 rounded-2xl border bg-card p-1.5">
        {durations.map((months) => {
          const current = months === selected;
          return (
            <li key={months}>
              <Link
                href={{ pathname: "/plans", query: { duration: months } }}
                scroll={false}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-xl px-4 text-[0.9375rem] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  current
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                {t("months", { count: months })}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
