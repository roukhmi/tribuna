import { Play } from "lucide-react";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";

/**
 * Decorative hero illustration: a TV and a phone, with two real order statuses
 * from the platform. No invented content, channels or numbers. Mirrors in RTL.
 */
export function HeroVisual() {
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-[6/5] w-full max-w-lg select-none">
      <div className="absolute inset-[12%] rounded-full bg-brand-glow blur-3xl" />

      <div className="absolute inset-x-[2%] top-[4%] rounded-2xl border bg-card p-2.5 shadow-2xl shadow-black/10 dark:shadow-black/40">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-linear-to-br from-secondary via-muted to-brand-soft">
          <div className="absolute inset-0 grid place-items-center">
            <span className="grid size-16 place-items-center rounded-full bg-primary shadow-lg sm:size-20">
              {/* Media symbols keep their direction in RTL layouts. */}
              <Play className="size-7 translate-x-0.5 fill-current text-primary-foreground sm:size-8" />
            </span>
          </div>
          <div className="absolute inset-x-5 bottom-4 h-1.5 overflow-hidden rounded-full bg-foreground/10">
            <div className="h-full w-2/5 rounded-full bg-primary" />
          </div>
        </div>
        <div className="mx-auto mt-2.5 h-1.5 w-1/5 rounded-full bg-border" />
      </div>

      <div className="absolute end-[3%] bottom-[2%] w-[28%] rounded-[1.4rem] border bg-card p-1.5 shadow-xl shadow-black/10 dark:shadow-black/40">
        <div className="flex aspect-[9/17] flex-col gap-1.5 rounded-[1rem] bg-linear-to-b from-secondary to-muted p-2.5">
          <div className="aspect-video rounded-md bg-brand-soft" />
          <div className="h-1.5 w-3/4 rounded-full bg-foreground/15" />
          <div className="h-1.5 w-1/2 rounded-full bg-foreground/10" />
          <div className="mt-auto h-6 rounded-lg bg-primary/80" />
        </div>
      </div>

      {/* Below the TV screen, so the chips never cover its progress bar. */}
      <div className="absolute start-[2%] bottom-[7%] flex flex-col items-start gap-2">
        <OrderStatusBadge status="PAID" className="shadow-md ring-1 ring-foreground/5" />
        <OrderStatusBadge status="ACTIVE" className="ms-6 shadow-md ring-1 ring-foreground/5" />
      </div>
    </div>
  );
}
