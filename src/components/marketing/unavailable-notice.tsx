import { CloudOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/** Shown in place of a section whose data could not be loaded (the rest of the page still works). */
export function UnavailableNotice({ className }: { className?: string }) {
  const t = useTranslations("Errors");
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-3 rounded-2xl border border-dashed bg-muted/50 p-5 text-muted-foreground",
        className,
      )}
    >
      <CloudOff aria-hidden="true" className="size-5 shrink-0" />
      <p>{t("unavailable")}</p>
    </div>
  );
}
