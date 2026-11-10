import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type NotFoundViewProps = {
  title: string;
  description: string;
  action: ReactNode;
  className?: string;
};

/** Shared 404 content so every "not found" response looks the same. */
export function NotFoundView({ title, description, action, className }: NotFoundViewProps) {
  return (
    <section
      className={cn(
        "page-container flex min-h-[60vh] flex-col items-center justify-center gap-4 py-20 text-center",
        className,
      )}
    >
      <p className="text-sm font-semibold tracking-wide text-brand-text">404</p>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <p className="max-w-md text-lg text-muted-foreground">{description}</p>
      <div className="mt-2">{action}</div>
    </section>
  );
}

export const notFoundActionClassName =
  "inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-semibold text-primary-foreground outline-none hover:bg-[color-mix(in_oklch,var(--primary),black_9%)] focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background";
