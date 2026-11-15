import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

/**
 * Buttons are comfortable to tap (44px by default) and keep a visible focus ring.
 * The lime button is the one action of a screen; "glass" sits on pictures (hero).
 * For navigation, apply `buttonVariants()` to a link instead of rendering a
 * <button>, so it keeps link semantics.
 */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-[0.625rem] border border-transparent bg-clip-padding font-bold whitespace-nowrap transition-[color,background-color,border-color,box-shadow,scale] duration-200 ease-(--ease-out-soft) outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:not-aria-[haspopup]:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover hover:shadow-[0_10px_40px_-8px_var(--primary-glow)]",
        glass: "bg-white/14 text-foreground backdrop-blur-md hover:bg-white/24",
        outline:
          "border-[color-mix(in_oklch,var(--foreground),transparent_80%)] bg-transparent text-foreground hover:bg-white/6 aria-expanded:bg-muted",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_7%)] aria-expanded:bg-muted",
        ghost: "text-foreground hover:bg-muted aria-expanded:bg-muted",
        destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20",
        link: "text-brand-text underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 rounded-lg px-3 text-sm",
        default: "h-11 px-5 text-[0.9375rem]",
        lg: "h-12 px-6 text-base",
        xl: "h-14 px-8 text-lg",
        icon: "size-11",
        "icon-sm": "size-9 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
