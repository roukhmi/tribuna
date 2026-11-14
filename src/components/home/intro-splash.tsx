"use client";

import { useLayoutEffect } from "react";
import { brand } from "@/config/brand";

const SEEN_KEY = "intro-seen";
const ACCENT_LETTERS = 2;

/*
 * Runs while the page is still loading, before the first paint: on a repeat visit
 * in the same browser session the splash is hidden at once (no flash).
 */
const BEFORE_PAINT = `(function(){var d=document.documentElement;try{if(sessionStorage.getItem("${SEEN_KEY}")){d.setAttribute("data-intro-seen","");return}sessionStorage.setItem("${SEEN_KEY}","1")}catch(e){}d.setAttribute("data-intro-playing","")})();`;

/**
 * The brand name rising letter by letter with a light beam, once per browser
 * session (2 seconds). Decorative: hidden from screen readers, never blocks clicks,
 * and skipped entirely for visitors who prefer reduced motion.
 */
export function IntroSplash({ nonce }: { nonce?: string }) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.hasAttribute("data-intro-seen")) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1";
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
    // Arriving here from another page of the site after the splash was already shown.
    if (seen && !root.hasAttribute("data-intro-playing")) {
      root.setAttribute("data-intro-seen", "");
      return;
    }
    root.setAttribute("data-intro-playing", "");
    const timer = window.setTimeout(() => root.setAttribute("data-intro-seen", ""), 2900);
    return () => window.clearTimeout(timer);
  }, []);

  const letters = [...brand.name.toUpperCase()];
  return (
    <>
      <script nonce={nonce} dangerouslySetInnerHTML={{ __html: BEFORE_PAINT }} />
      <div className="intro" aria-hidden="true">
        <div className="intro-beam" />
        <div className="intro-word">
          {letters.map((letter, index) => (
            <span
              key={index}
              className={index >= letters.length - ACCENT_LETTERS ? "text-primary" : undefined}
              style={{ animationDelay: `${0.08 * index}s` }}
            >
              {letter}
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
