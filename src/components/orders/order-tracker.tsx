import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import type { OrderStatusValue } from "@/features/orders/status";
import { trackerSteps } from "@/features/orders/tracker";
import { cn } from "@/lib/utils";

/**
 * Where an order stands: five steps from "order placed" to "active". Vertical on
 * phones, horizontal from 640px. The current step is marked for screen readers
 * (aria-current="step") and visually (amber ring), never by colour alone.
 */
export function OrderTracker({ status }: { status: OrderStatusValue }) {
  const t = useTranslations("Account.order");
  const steps = trackerSteps(status);
  if (!steps) return null;

  return (
    <ol aria-label={t("progress")} className="grid gap-0 sm:grid-cols-5 sm:gap-2">
      {steps.map(({ step, state }, index) => (
        <li
          key={step}
          aria-current={state === "current" ? "step" : undefined}
          className="relative flex gap-4 pb-6 last:pb-0 sm:flex-col sm:gap-3 sm:pb-0"
        >
          {index < steps.length - 1 ? (
            <span
              aria-hidden="true"
              className={cn(
                "absolute start-[1.1875rem] top-10 bottom-0 w-0.5 sm:start-12 sm:end-[-0.5rem] sm:top-[1.1875rem] sm:bottom-auto sm:h-0.5 sm:w-auto",
                state === "done" ? "bg-primary" : "bg-border",
              )}
            />
          ) : null}
          <span
            className={cn(
              "relative grid size-10 shrink-0 place-items-center rounded-full border-2 text-sm font-bold tabular-nums",
              state === "done" && "border-primary bg-primary text-primary-foreground",
              state === "current" && "border-primary bg-card text-brand-text ring-4 ring-primary/25",
              state === "upcoming" && "border-border bg-card text-muted-foreground",
            )}
          >
            {state === "done" ? <Check aria-hidden="true" className="size-5" /> : index + 1}
          </span>
          <span className="pt-2 sm:pt-0">
            <span className={cn("block font-semibold", state === "upcoming" && "text-muted-foreground")}>
              {t(`steps.${step}`)}
            </span>
            <span className="sr-only">, {t(`stepState.${state}`)}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
