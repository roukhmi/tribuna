import type { ReactNode } from "react";

type NotFoundViewProps = {
  title: string;
  description: string;
  action: ReactNode;
};

/** Shared 404 layout so every "not found" response looks the same. */
export function NotFoundView({ title, description, action }: NotFoundViewProps) {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-xl flex-col items-center justify-center gap-4 px-4 text-center"
    >
      <p className="text-sm font-semibold tracking-wide text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold tracking-tight text-balance">{title}</h1>
      <p className="text-lg text-pretty text-muted-foreground">{description}</p>
      <div className="mt-2">{action}</div>
    </main>
  );
}

export const notFoundActionClassName =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50";
