/**
 * Theme preference, persisted in a cookie so the server can render the right
 * class on <html> (no flash, no inline script). "system" follows the OS.
 */
export const THEME_COOKIE = "theme";
export const THEME_PREFERENCES = ["light", "dark", "system"] as const;
export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export function parseThemePreference(value: string | undefined | null): ThemePreference {
  return value === "light" || value === "dark" ? value : "system";
}

/** Class for <html>: "light", "dark", or none for "system". */
export function themeClassName(theme: ThemePreference): string | undefined {
  return theme === "system" ? undefined : theme;
}

export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
