import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { FaqEntryView } from "@/features/faq/queries";
import { cn } from "@/lib/utils";

/**
 * A simple list of questions (home and plans pages), one card per question.
 * "large" is the home page's bigger type.
 */
export function FaqAccordion({
  entries,
  size = "default",
}: {
  entries: readonly FaqEntryView[];
  size?: "default" | "large";
}) {
  const large = size === "large";
  return (
    <Accordion className="grid gap-2">
      {entries.map((entry) => (
        <AccordionItem
          key={entry.id}
          value={entry.id}
          className="rounded-[0.625rem] bg-card transition-colors not-last:border-b-0 hover:bg-secondary"
        >
          <AccordionTrigger className={cn("px-5 sm:px-7", large ? "py-6 text-lg sm:text-[1.3125rem]" : "py-5")}>
            {entry.question}
          </AccordionTrigger>
          <AccordionContent
            className={cn("border-t border-black/25 px-5 pt-5 sm:px-7", large && "text-base sm:text-lg sm:leading-7")}
          >
            {entry.answer.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
