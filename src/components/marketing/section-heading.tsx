import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id?: string;
  title: string;
  description?: ReactNode;
  /** Heading level: page titles use h1, sections h2. */
  as?: "h1" | "h2";
  className?: string;
};

/** Section and page titles: always start-aligned, one type scale across the site. */
export function SectionHeading({ id, title, description, as: Heading = "h2", className }: SectionHeadingProps) {
  return (
    <div className={cn("max-w-2xl space-y-3", className)}>
      <Heading
        id={id}
        className={cn(
          "font-bold tracking-tight",
          Heading === "h1" ? "text-4xl leading-[1.08] sm:text-5xl" : "text-3xl leading-tight sm:text-4xl",
        )}
      >
        {title}
      </Heading>
      {description ? <p className="text-lg leading-relaxed text-muted-foreground">{description}</p> : null}
    </div>
  );
}
