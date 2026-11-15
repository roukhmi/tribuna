import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

/** How many final letters of the name are lit in lime ("TRIBU" + "NA"). */
const ACCENT_LETTERS = 2;

/**
 * The wordmark: the brand name (from src/config/brand.ts) in condensed capitals,
 * its last letters in lime. Screen readers read the name as one word.
 */
export function BrandLogo({ className }: { className?: string }) {
  const head = brand.name.slice(0, -ACCENT_LETTERS);
  const tail = brand.name.slice(-ACCENT_LETTERS);
  return (
    <span className={cn("display text-[1.875rem] leading-none font-black tracking-[0.03em]", className)}>
      {head}
      <span className="text-primary">{tail}</span>
    </span>
  );
}
