import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Label + control + hint or error, wired with ids for aria-describedby. */
export function FormField({
  id,
  label,
  optional,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  optional?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label}
        {optional ? <span className="font-normal text-muted-foreground">{optional}</span> : null}
      </Label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** aria-describedby for a field: its error when there is one, otherwise its hint. */
export function describedBy(id: string, { error, hint }: { error?: string; hint?: string }) {
  if (error) return `${id}-error`;
  return hint ? `${id}-hint` : undefined;
}

export function FormAlert({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      role="alert"
      tabIndex={-1}
      className={cn(
        "rounded-xl border border-destructive/40 bg-destructive/5 p-4 font-medium text-destructive outline-none",
        className,
      )}
    >
      {children}
    </p>
  );
}

export function FormNotice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      role="status"
      className={cn("rounded-xl border bg-status-success-bg p-4 font-medium text-status-success-fg", className)}
    >
      {children}
    </p>
  );
}
