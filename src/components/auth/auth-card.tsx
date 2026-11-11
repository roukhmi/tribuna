import type { ReactNode } from "react";

/** Title, optional subtitle and the form, in a card. The page's only h1. */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <>
      <div className="rounded-3xl border bg-card p-6 shadow-xl shadow-black/5 sm:p-8 dark:shadow-black/30">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {subtitle ? <p className="mt-2 text-muted-foreground">{subtitle}</p> : null}
        <div className="mt-7">{children}</div>
      </div>
      {footer ? <div className="mt-6 text-center text-[0.9375rem] text-muted-foreground">{footer}</div> : null}
    </>
  );
}
