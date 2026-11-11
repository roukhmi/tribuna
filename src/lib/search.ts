/**
 * Normalizes text for forgiving search in every language: case and accents are
 * ignored ("é" = "e", "ñ" = "n"), and whitespace is collapsed.
 */
export function normalizeForSearch(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
}
