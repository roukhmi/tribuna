"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { parseThemePreference, THEME_PREFERENCES, type ThemePreference } from "@/lib/theme";
import { useTheme } from "./theme-provider";

const ICONS: Record<ThemePreference, LucideIcon> = { light: Sun, dark: Moon, system: Monitor };

/** Compact theme menu for the desktop header. */
export function ThemeMenu({ className }: { className?: string }) {
  const t = useTranslations("Theme");
  const { theme, setTheme } = useTheme();
  const CurrentIcon = ICONS[theme];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            className={className}
            aria-label={t("current", { theme: t(theme) })}
            title={t("label")}
          />
        }
      >
        <CurrentIcon aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-44">
        <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(parseThemePreference(String(value)))}>
          {THEME_PREFERENCES.map((preference) => {
            const Icon = ICONS[preference];
            return (
              <DropdownMenuRadioItem key={preference} value={preference}>
                <Icon aria-hidden="true" className="size-4" />
                {t(preference)}
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Large, always-visible theme choice (mobile menu): three buttons. */
export function ThemeOptions({ className }: { className?: string }) {
  const t = useTranslations("Theme");
  const { theme, setTheme } = useTheme();

  return (
    <fieldset className={className}>
      <legend className="mb-2 text-sm font-semibold text-muted-foreground">{t("label")}</legend>
      <div className="grid grid-cols-3 gap-2">
        {THEME_PREFERENCES.map((preference) => {
          const Icon = ICONS[preference];
          const selected = theme === preference;
          return (
            <button
              key={preference}
              type="button"
              aria-pressed={selected}
              onClick={() => setTheme(preference)}
              className={cn(
                "flex min-h-12 items-center justify-center gap-2 rounded-xl border px-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                selected ? "border-primary bg-brand-soft text-foreground" : "bg-card hover:bg-muted",
              )}
            >
              <Icon aria-hidden="true" className="size-4" />
              {t(preference)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
