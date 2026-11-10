/**
 * Normalizes text for forgiving search in all three languages:
 * case and French accents are ignored ("é" = "e"), and Arabic diacritics and
 * letter variants are folded (أ/إ/آ → ا, ى → ي, ة → ه).
 */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[ً-ٰٟ]/g, "")
    .replace(/[آأإ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/\s+/g, " ")
    .trim();
}
