import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SectionHeadingProps = {
  id?: string;
  title: ReactNode;
  description?: ReactNode;
  /** Small lime label above the title. */
  eyebrow?: string;
  /** Heading level: page titles use h1, sections h2. */
  as?: "h1" | "h2";
  align?: "start" | "center";
  className?: string;
};

/** Section and page titles: big condensed capitals, one type scale across the site. */
export function SectionHeading({
  id,
  title,
  description,
  eyebrow,
  as: Heading = "h2",
  align = "start",
  className,
}: SectionHeadingProps) {
  return (
    <div className={cn("max-w-3xl", align === "center" && "mx-auto text-center", className)}>
      {eyebrow ? <p className="mb-4 eyebrow">{eyebrow}</p> : null}
      <Heading
        id={id}
        className={cn(
          "display font-black",
          Heading === "h1"
            ? "text-[clamp(2.75rem,5.5vw,4.75rem)] leading-[0.92]"
            : "text-[clamp(2.75rem,6vw,5.25rem)] leading-[0.9]",
        )}
      >
        {title}
      </Heading>
      {description ? (
        <p
          className={cn(
            "mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground sm:text-[1.1875rem]",
            align === "center" && "mx-auto",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}
