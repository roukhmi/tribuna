"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type MouseEvent } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** One duration, with every text already formatted on the server (no Intl differences at hydration). */
export type PricingCardView = {
  months: number;
  durationLabel: string;
  price: string;
  monthly: string;
  saving: string | null;
  isBestValue: boolean;
  ctaLabel: string;
};

type PricingSelectorProps = {
  options: readonly PricingCardView[];
  initialMonths: number;
  /** Unique per page section (ids and the radio group name). */
  idPrefix: string;
  /** Keep ?duration= in the address bar in sync, so the choice can be shared (plans page). */
  syncUrl?: boolean;
  headingLevel?: "h2" | "h3";
};

/**
 * The duration buttons and the four cards show one choice: picking "12 months"
 * in the buttons lights up the 12-month card, and clicking a card selects it.
 * The buttons are native radio inputs (arrow keys, screen readers, no JavaScript
 * needed to submit), and every card keeps its own order link.
 */
export function PricingSelector({
  options,
  initialMonths,
  idPrefix,
  syncUrl = false,
  headingLevel: Heading = "h3",
}: PricingSelectorProps) {
  const t = useTranslations("Plans");
  const [selected, setSelected] = useState(initialMonths);
  const cards = useRef(new Map<number, HTMLElement>());

  function select(months: number, { reveal }: { reveal: boolean }) {
    setSelected(months);
    if (syncUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set("duration", String(months));
      window.history.replaceState(window.history.state, "", url);
    }
    // On phones the cards are stacked: bring the chosen one into view.
    const card = cards.current.get(months);
    if (reveal && card) {
      const { top, bottom } = card.getBoundingClientRect();
      if (top < 80 || bottom > window.innerHeight) {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      }
    }
  }

  function selectCard(event: MouseEvent<HTMLElement>, months: number) {
    if ((event.target as HTMLElement).closest("a")) return;
    select(months, { reveal: false });
  }

  return (
    <div>
      <fieldset className="flex justify-center sm:justify-start">
        <legend className="sr-only">{t("duration")}</legend>
        <div className="grid w-full max-w-md grid-cols-2 gap-1 rounded-2xl border bg-card p-1.5 sm:inline-grid sm:w-auto sm:max-w-none sm:grid-cols-4">
          {options.map((option) => {
            const checked = option.months === selected;
            return (
              <label
                key={option.months}
                className={cn(
                  "relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl px-4 text-[0.9375rem] font-semibold whitespace-nowrap transition-colors duration-200 select-none has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  checked
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <input
                  type="radio"
                  name={`${idPrefix}-duration`}
                  value={option.months}
                  checked={checked}
                  onChange={() => select(option.months, { reveal: true })}
                  className="sr-only"
                />
                {option.durationLabel}
              </label>
            );
          })}
        </div>
      </fieldset>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {options.map((option) => {
          const isSelected = option.months === selected;
          const headingId = `${idPrefix}-${option.months}`;
          return (
            <li key={option.months} className="flex">
              <article
                ref={(node) => {
                  if (node) cards.current.set(option.months, node);
                  else cards.current.delete(option.months);
                }}
                aria-labelledby={headingId}
                aria-current={isSelected ? "true" : undefined}
                data-selected={isSelected ? "" : undefined}
                onClick={(event) => selectCard(event, option.months)}
                className={cn(
                  "relative flex w-full cursor-pointer flex-col rounded-3xl border bg-card shade p-6 transition-[translate,box-shadow,border-color] duration-300 ease-out [--shade-at:100%_0%]",
                  isSelected
                    ? "border-primary shadow-xl ring-1 ring-primary [--shade-strength:var(--shade-strength-strong)] [--shade:var(--light-amber)] lg:-translate-y-1.5"
                    : "[--shade-strength:var(--shade-strength-soft)] [--shade:var(--light-court)] hover:border-[color-mix(in_oklch,var(--foreground),transparent_75%)]",
                )}
              >
                <div className="flex min-h-7 flex-wrap items-center justify-between gap-2">
                  {option.isBestValue ? (
                    <span className="rounded-full border border-[color-mix(in_oklch,var(--brand-text),transparent_60%)] px-2.5 py-0.5 text-xs font-semibold text-brand-text">
                      {t("bestValue")}
                    </span>
                  ) : (
                    <span aria-hidden="true" />
                  )}
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-text">
                      <Check aria-hidden="true" className="size-4" />
                      {t("selected")}
                    </span>
                  ) : null}
                </div>

                <Heading id={headingId} className="mt-4 text-lg font-semibold">
                  {option.durationLabel}
                </Heading>
                <p className="mt-1 text-4xl font-bold tracking-tight tabular-nums">{option.price}</p>
                <p className="mt-1 text-[0.9375rem] text-muted-foreground">{option.monthly}</p>
                <p className="mt-3 min-h-6 text-sm font-semibold text-status-success-fg">{option.saving}</p>

                <Link
                  href={{ pathname: "/checkout", query: { duration: option.months } }}
                  className={cn(
                    buttonVariants({ size: "lg", variant: isSelected ? "default" : "outline" }),
                    "mt-5 w-full",
                  )}
                >
                  {option.ctaLabel}
                </Link>
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
