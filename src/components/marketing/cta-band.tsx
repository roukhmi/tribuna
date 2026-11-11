import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type CtaBandProps = {
  id: string;
  title: string;
  text?: string;
  cta: string;
  href: "/contact" | "/plans";
};

/** Closing call to action of a page: one sentence, one button, lit from the side. */
export function CtaBand({ id, title, text, cta, href }: CtaBandProps) {
  return (
    <section aria-labelledby={id} className="page-container pb-20 sm:pb-28">
      <div className="flex flex-col items-start gap-6 rounded-3xl border bg-card shade p-8 [--shade-at:100%_50%] [--shade-size:70%_140%] sm:p-12 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-2xl space-y-3">
          <h2 id={id} className="text-3xl font-bold tracking-tight">
            {title}
          </h2>
          {text ? <p className="text-lg leading-relaxed text-muted-foreground">{text}</p> : null}
        </div>
        <Link href={href} className={cn(buttonVariants({ size: "xl" }), "shrink-0")}>
          {cta}
        </Link>
      </div>
    </section>
  );
}
