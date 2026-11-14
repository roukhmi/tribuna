"use client";

import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { WALL_TILES } from "@/config/media";
import { cn } from "@/lib/utils";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const media = window.matchMedia(REDUCED_MOTION);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function subscribeVisibility(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

/** The wall shows the tiles one and a half times, so the tilted frame is always full. */
const CELLS = [...WALL_TILES, ...WALL_TILES.slice(0, 12)];

/**
 * The home page hero: a tilted wall of football (and some cinema) pictures behind
 * the headline, slowly drifting, with a few tiles playing muted loops. Purely
 * decorative — nothing to click — and darkened so the text stays readable.
 *
 *  • Pause button for the motion (WCAG 2.2.2); nothing moves for reduced motion.
 *  • Stops when scrolled out of view or when the tab is hidden (saves CPU/battery).
 *  • Always dark, whatever the theme.
 */
export function PosterWallHero({ children }: { children: ReactNode }) {
  const t = useTranslations("Home.hero");
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => true,
  );
  const tabVisible = useSyncExternalStore(
    subscribeVisibility,
    () => document.visibilityState === "visible",
    () => false,
  );
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const root = useRef<HTMLElement>(null);
  const wall = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.05,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const moving = !reducedMotion && !paused && inView && tabVisible;

  useEffect(() => {
    wall.current?.querySelectorAll("video").forEach((video) => {
      if (moving) video.play().catch(() => {});
      else video.pause();
    });
  }, [moving]);

  return (
    <section ref={root} className="relative isolate overflow-hidden bg-[oklch(0.11_0.01_258)] text-white">
      <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
        <div className="poster-wall-frame">
          <div ref={wall} data-moving={moving ? "" : undefined} className="poster-wall">
            {CELLS.map((cell, index) => (
              <div key={index} className="relative aspect-video overflow-hidden rounded-md bg-black/60">
                {cell.video && index < WALL_TILES.length && !reducedMotion ? (
                  <video
                    src={cell.video}
                    poster={cell.poster}
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    tabIndex={-1}
                    className="size-full object-cover"
                  />
                ) : (
                  <Image
                    src={cell.poster}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 18rem, 40vw"
                    loading={index < 12 ? "eager" : "lazy"}
                    className="object-cover"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
        {/* Darkening: overall, stronger in the centre behind the text, and at the edges. */}
        <div className="absolute inset-0 bg-[oklch(0.1_0.01_258/0.62)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_50%,oklch(0.08_0.01_258/0.6),transparent_75%)]" />
        <div className="absolute inset-x-0 top-0 h-32 bg-linear-to-b from-[oklch(0.1_0.01_258/0.9)] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-[oklch(0.1_0.01_258)] to-transparent" />
      </div>

      <div className="hero-copy relative page-container flex min-h-[min(calc(100svh-4rem),44rem)] flex-col items-center justify-center py-20 text-center sm:py-24">
        {children}
      </div>

      {!reducedMotion ? (
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          aria-label={paused ? t("play") : t("pause")}
          className="absolute end-4 bottom-6 grid size-11 place-items-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur-sm transition-colors outline-none hover:bg-black/70 focus-visible:ring-3 focus-visible:ring-white/80 sm:end-6"
        >
          {paused ? (
            <Play aria-hidden="true" className="size-4 translate-x-px fill-current" />
          ) : (
            <Pause aria-hidden="true" className="size-4 fill-current" />
          )}
        </button>
      ) : null}

      {/* Curved amber edge between the hero and the page. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-px h-10 overflow-hidden">
        <div
          className={cn(
            "absolute inset-x-[-10%] top-0 h-[200%] rounded-[50%] border-t-2",
            "border-[color-mix(in_oklch,var(--primary),transparent_25%)] bg-background",
          )}
        />
      </div>
    </section>
  );
}
