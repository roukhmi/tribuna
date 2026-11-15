"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** One duration, with every text already formatted on the server (no Intl differences at hydration). */
export type PricingCardView = {
  months: number;
  durationLabel: string;
  price: string;
  /** The same price split for display: lead + big integer + raised rest. */
  priceParts: { lead: string; integer: string; rest: string };
  monthly: string;
  saving: string | null;
  /** "−33%", shown in the duration buttons on wide screens. */
  savingShort: string | null;
  isBestValue: boolean;
  ctaLabel: string;
};

type PricingSelectorProps = {
  options: readonly PricingCardView[];
  /** What every duration includes (the plan's features). */
  included: readonly string[];
  initialMonths: number;
  /** Unique per page section (ids and the radio group name). */
  idPrefix: string;
  /** Keep ?duration= in the address bar in sync, so the choice can be shared (plans page). */
  syncUrl?: boolean;
  headingLevel?: "h2" | "h3";
  centered?: boolean;
};

type Box = { left: number; top: number; width: number; height: number };

/** Counts the big number up to its value (0.6 s), then restores the server text. */
function countUp(element: HTMLElement | undefined, finalText: string) {
  const target = Number(finalText.replace(/\D/g, ""));
  if (!element || !target || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const start = performance.now();
  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / 600);
    const eased = 1 - (1 - progress) ** 3;
    element.textContent = progress < 1 ? String(Math.round(target * eased)) : finalText;
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/**
 * The duration buttons and the four cards show one choice: picking "12 months"
 * in the buttons lights up the 12-month card (a lime pill slides to the button),
 * and clicking a card selects it. The buttons are native radio inputs (arrow keys,
 * screen readers, no JavaScript needed), and every card keeps its own order link.
 */
export function PricingSelector({
  options,
  included,
  initialMonths,
  idPrefix,
  syncUrl = false,
  headingLevel: Heading = "h3",
  centered = false,
}: PricingSelectorProps) {
  const t = useTranslations("Plans");
  const [selected, setSelected] = useState(initialMonths);
  const [pill, setPill] = useState<Box | null>(null);
  const group = useRef<HTMLDivElement>(null);
  const buttons = useRef(new Map<number, HTMLElement>());
  const cards = useRef(new Map<number, HTMLElement>());
  const numbers = useRef(new Map<number, HTMLElement>());

  const placePill = useCallback(() => {
    const button = buttons.current.get(selected);
    if (!button) return;
    setPill({ left: button.offsetLeft, top: button.offsetTop, width: button.offsetWidth, height: button.offsetHeight });
  }, [selected]);

  useLayoutEffect(placePill, [placePill]);

  useEffect(() => {
    const element = group.current;
    if (!element) return;
    const observer = new ResizeObserver(placePill);
    observer.observe(element);
    document.fonts?.ready.then(placePill).catch(() => {});
    return () => observer.disconnect();
  }, [placePill]);

  function select(months: number, { reveal }: { reveal: boolean }) {
    if (months === selected) return;
    setSelected(months);
    const option = options.find((item) => item.months === months);
    if (option) countUp(numbers.current.get(months), option.priceParts.integer);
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
      <fieldset className={cn("flex", centered ? "justify-center" : "justify-start")}>
        <legend className="sr-only">{t("duration")}</legend>
        <div
          ref={group}
          className="relative grid w-full max-w-md grid-cols-2 gap-1 rounded-[1.25rem] border bg-card p-1.5 sm:inline-flex sm:w-auto sm:max-w-none sm:rounded-full"
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute rounded-full bg-primary shadow-[0_8px_30px_-6px_rgb(200_240_49/0.55)] transition-[left,top,width,height] duration-450 ease-(--ease-out-soft)",
              !pill && "hidden",
            )}
            style={pill ?? undefined}
          />
          {options.map((option) => {
            const checked = option.months === selected;
            return (
              <label
                key={option.months}
                ref={(node) => {
                  if (node) buttons.current.set(option.months, node);
                  else buttons.current.delete(option.months);
                }}
                className={cn(
                  "relative z-1 inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-[0.9375rem] font-bold whitespace-nowrap transition-colors duration-300 select-none has-focus-visible:ring-3 has-focus-visible:ring-ring/60 sm:px-6",
                  checked ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  // Before the pill is measured (first paint), the checked button is filled itself.
                  checked && !pill && "bg-primary",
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
                {option.savingShort ? (
                  <small className="hidden text-[0.6875rem] font-extrabold opacity-80 md:inline">
                    {option.savingShort}
                  </small>
                ) : null}
              </label>
            );
          })}
        </div>
      </fieldset>

      <ul className="mt-11 grid gap-4.5 sm:grid-cols-2 lg:grid-cols-4">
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
                  "relative flex w-full cursor-pointer flex-col overflow-hidden rounded-[1.25rem] border bg-linear-to-b from-card to-muted p-7 text-start transition-[translate,border-color,box-shadow] duration-400 ease-(--ease-out-soft) hover:-translate-y-2",
                  isSelected
                    ? "border-primary shadow-[0_0_0_1px_var(--primary),0_30px_80px_-20px_rgb(200_240_49/0.35)]"
                    : "hover:border-[#3a4555]",
                )}
              >
                {isSelected ? <span aria-hidden="true" className="plan-glow" /> : null}
                <div className="relative mb-5.5 flex min-h-6.5 items-center justify-between gap-2">
                  <Heading
                    id={headingId}
                    className="display text-[1.625rem] leading-none font-extrabold whitespace-nowrap"
                  >
                    {option.durationLabel}
                  </Heading>
                  {option.isBestValue ? (
                    <span className="rounded-md bg-primary px-2 py-1 text-[0.625rem] leading-none font-extrabold tracking-[0.08em] whitespace-nowrap text-primary-foreground uppercase">
                      {t("bestValue")}
                    </span>
                  ) : null}
                </div>

                <p className="relative">
                  <span className="sr-only">{option.price}</span>
                  <span
                    aria-hidden="true"
                    className="display text-[4rem] leading-none font-black tracking-[-0.02em] tabular-nums"
                  >
                    {option.priceParts.lead}
                    <span
                      ref={(node) => {
                        if (node) numbers.current.set(option.months, node);
                        else numbers.current.delete(option.months);
                      }}
                    >
                      {option.priceParts.integer}
                    </span>
                    <span className="ms-0.5 align-top text-[1.75rem] leading-none">{option.priceParts.rest}</span>
                  </span>
                </p>
                <p className="relative mt-2 mb-1.5 text-sm text-muted-foreground">
                  {option.monthly} · {t("paidOnce")}
                </p>
                <p className="relative min-h-5 text-sm font-extrabold text-primary">{option.saving}</p>
                {isSelected ? <span className="sr-only">{t("selected")}</span> : null}

                <Link
                  href={{ pathname: "/checkout", query: { duration: option.months } }}
                  className={cn(
                    buttonVariants({ size: "lg", variant: isSelected ? "default" : "outline" }),
                    "relative my-5.5 w-full",
                  )}
                >
                  {option.ctaLabel}
                </Link>

                {included.length > 0 ? (
                  <ul className="relative mt-auto grid gap-2.5 border-t pt-4.5 text-sm text-muted-foreground">
                    {included.map((feature) => (
                      <li key={feature} className="flex gap-2.5">
                        <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                          <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                        </span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
