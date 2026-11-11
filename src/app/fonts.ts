import { Figtree } from "next/font/google";

/**
 * Self-hosted at build time by next/font (no request to Google at runtime, so the
 * CSP keeps font-src 'self'). Figtree covers every character of English, French
 * and Spanish (latin + latin-ext: é, ç, ñ, ¿, ¡…).
 */
const figtree = Figtree({
  subsets: ["latin", "latin-ext"],
  variable: "--font-figtree",
  display: "swap",
});

export const fontVariables = figtree.variable;
