import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import type { FaqEntryView } from "@/features/faq/queries";

/** A simple list of questions (home and plans pages). */
export function FaqAccordion({ entries }: { entries: readonly FaqEntryView[] }) {
  return (
    <Accordion className="rounded-2xl border bg-card px-5 sm:px-6">
      {entries.map((entry) => (
        <AccordionItem key={entry.id} value={entry.id}>
          <AccordionTrigger>{entry.question}</AccordionTrigger>
          <AccordionContent>
            {entry.answer.split(/\n{2,}/).map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
