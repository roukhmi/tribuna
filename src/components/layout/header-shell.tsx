"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "@/i18n/navigation";

/**
 * The fixed header bar. Over the home hero it starts transparent (a dark fade so
 * the links stay readable on the pictures) and turns solid once the page scrolls;
 * on every other page it is solid from the start.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const overHero = usePathname() === "/";
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!overHero) return;
    const update = () => setScrolled(window.scrollY > 40);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [overHero]);

  return (
    <header
      data-solid={!overHero || scrolled ? "" : undefined}
      className="fixed inset-x-0 top-0 z-40 flex h-18 items-center border-b border-transparent bg-linear-to-b from-black/80 to-transparent transition-[background-color,border-color,backdrop-filter] duration-300 data-solid:border-white/6 data-solid:bg-background/86 data-solid:bg-none data-solid:backdrop-blur-[14px] print:hidden"
    >
      {children}
    </header>
  );
}
