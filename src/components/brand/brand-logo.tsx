import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

/**
 * Brand mark + name, both read from src/config/brand.ts. The mark is applied as a
 * CSS mask so it takes the current text colour in light and dark themes.
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-lg font-semibold tracking-tight", className)}>
      <span
        aria-hidden="true"
        className="size-7 shrink-0 bg-current"
        style={{
          maskImage: `url(${brand.markPath})`,
          WebkitMaskImage: `url(${brand.markPath})`,
          maskSize: "contain",
          maskRepeat: "no-repeat",
          maskPosition: "center",
        }}
      />
      <span>{brand.name}</span>
    </span>
  );
}
