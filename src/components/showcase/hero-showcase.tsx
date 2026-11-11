"use client";

import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { Scene, SCENE_LIGHT, sceneClass, SCENES } from "./scenes";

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

/**
 * The hero's animated preview: a screen playing illustrated scenes (football,
 * basketball, tennis, cinema) one after the other, with the playlist below.
 *
 *  • Pause/play button (WCAG 2.2.2): moving content that lasts more than 5 s.
 *  • Prefers reduced motion: nothing moves or advances; scenes can still be picked.
 *  • Stops when scrolled out of view or when the tab is hidden (saves battery).
 *  • The server renders it still; motion starts after hydration.
 */
export function HeroShowcase({ className }: { className?: string }) {
  const t = useTranslations("Showcase");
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
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(false);
  // Restarts the progress bar whenever a scene starts.
  const [cycle, setCycle] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.2,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const motionAllowed = !reducedMotion;
  const playing = motionAllowed && !paused && inView && tabVisible;
  const scene = SCENES[active] ?? SCENES[0];

  function show(index: number) {
    setActive(index);
    setCycle((value) => value + 1);
  }

  return (
    <div
      ref={root}
      className={cn("transition-[--frame-light] duration-700", className)}
      style={{ "--frame-light": SCENE_LIGHT[scene] } as CSSProperties}
    >
      <div className="rounded-[1.75rem] border bg-card shade p-2 shadow-2xl shadow-black/10 [--shade-at:50%_100%] [--shade-size:95%_75%] [--shade:var(--frame-light)] sm:p-2.5 dark:shadow-black/40">
        <div className="relative aspect-video overflow-hidden rounded-[1.25rem] bg-black">
          <div role="img" aria-label={t(`descriptions.${scene}`)} className="absolute inset-0">
            {SCENES.map((name, index) => (
              <div
                key={name}
                className={cn(
                  "absolute inset-0 transition-opacity duration-700 ease-out",
                  index === active ? "opacity-100" : "opacity-0",
                )}
              >
                <Scene name={name} running={playing && index === active} />
              </div>
            ))}
          </div>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white"
          >
            <span className="size-1.5 rounded-full bg-(--frame-light)" />
            {t(`scenes.${scene}`)}
          </span>
          {motionAllowed ? (
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? t("play") : t("pause")}
              className="absolute end-2.5 bottom-2.5 grid size-11 place-items-center rounded-full bg-black/60 text-white transition-colors outline-none hover:bg-black/75 focus-visible:ring-3 focus-visible:ring-white/80"
            >
              {paused ? (
                <Play aria-hidden="true" className="size-5 translate-x-px fill-current" />
              ) : (
                <Pause aria-hidden="true" className="size-5 fill-current" />
              )}
            </button>
          ) : null}
        </div>
      </div>

      <div role="group" aria-label={t("choose")} className="mt-3 grid grid-cols-4 gap-2 sm:gap-3">
        {SCENES.map((name, index) => {
          const current = index === active;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={current}
              onClick={() => show(index)}
              className={cn(
                "group relative overflow-hidden rounded-xl border bg-card text-start transition-[border-color] outline-none focus-visible:ring-3 focus-visible:ring-ring/60",
                current ? "border-primary" : "hover:border-[color-mix(in_oklch,var(--foreground),transparent_70%)]",
              )}
            >
              <span aria-hidden="true" className="block aspect-video overflow-hidden bg-black">
                <Scene
                  name={name}
                  running={false}
                  className={cn(
                    "transition-opacity duration-300",
                    current ? "opacity-100" : "opacity-60 group-hover:opacity-85",
                  )}
                />
              </span>
              <span className="block truncate px-2 py-1.5 text-xs font-semibold sm:text-sm">{t(`scenes.${name}`)}</span>
              {current && motionAllowed ? (
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-border">
                  <span
                    key={cycle}
                    onAnimationEnd={() => show((active + 1) % SCENES.length)}
                    className={cn("block h-full bg-primary", sceneClass.progress)}
                    style={{ animationPlayState: playing ? "running" : "paused" }}
                  />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
