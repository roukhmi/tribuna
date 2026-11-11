import { brand } from "@/config/brand";
import { cn } from "@/lib/utils";

/**
 * Brand mark + name, both read from src/config/brand.ts. The mark (a single-colour
 * SVG applied as a CSS mask) sits on an amber tile, so it reads the same in light
 * and dark themes.
 */
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight", className)}>
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-[0.6rem] bg-primary">
        <span
          className="size-4 bg-primary-foreground"
          style={{
            maskImage: `url(${brand.markPath})`,
            WebkitMaskImage: `url(${brand.markPath})`,
            maskSize: "contain",
            maskRepeat: "no-repeat",
            maskPosition: "center",
          }}
        />
      </span>
      <span>{brand.name}</span>
    </span>
  );
}
