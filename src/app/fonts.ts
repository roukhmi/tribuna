import { Barlow, Barlow_Condensed } from "next/font/google";

/**
 * Self-hosted at build time by next/font (no request to Google at runtime, so the
 * CSP keeps font-src 'self'). Both cover every character of English, French and
 * Spanish (latin + latin-ext: é, ç, ñ, ¿, ¡…).
 *  - Barlow: body text, buttons, forms.
 *  - Barlow Condensed: the big uppercase display titles (hero, sections, prices).
 */
const barlow = Barlow({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-barlow",
  display: "swap",
});

const barlowCondensed = Barlow_Condensed({
  subsets: ["latin", "latin-ext"],
  weight: ["600", "700", "800", "900"],
  variable: "--font-barlow-condensed",
  display: "swap",
});

export const fontVariables = `${barlow.variable} ${barlowCondensed.variable}`;
