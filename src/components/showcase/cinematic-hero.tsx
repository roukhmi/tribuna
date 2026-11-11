"use client";

import { Pause, Play } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { SHOWCASE_SCENES } from "@/config/media";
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

/**
 * The home page hero: a full-width video (football, basketball, cinema) behind the
 * headline, with the playlist and a pause button.
 *
 *  • Only the video on screen is downloaded; the others show their poster.
 *  • Pause/play button (WCAG 2.2.2), and nothing moves for reduced motion
 *    (posters only; videos can still be picked).
 *  • Stops when scrolled out of view or when the tab is hidden.
 *  • Always dark, whatever the theme, so the text stays readable over the video.
 */
export function CinematicHero({ children }: { children: ReactNode }) {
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
  const [cycle, setCycle] = useState(0);
  const root = useRef<HTMLElement>(null);
  const videos = useRef<Array<HTMLVideoElement | null>>([]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.15,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const motionAllowed = !reducedMotion;
  const playing = motionAllowed && !paused && inView && tabVisible;
  const scene = SHOWCASE_SCENES[active] ?? SHOWCASE_SCENES[0];

  useEffect(() => {
    videos.current.forEach((video, index) => {
      if (!video) return;
      if (playing && index === active) {
        // Autoplay can still be refused (data saver…): the poster then stays.
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }, [playing, active]);

  function show(index: number) {
    setActive(index);
    setCycle((value) => value + 1);
  }

  return (
    <section
      ref={root}
      className="relative isolate overflow-hidden border-b border-white/10 bg-[oklch(0.13_0.012_258)] text-white transition-[--frame-light] duration-700"
      style={{ "--frame-light": scene.light } as CSSProperties}
    >
      <div role="img" aria-label={t(`descriptions.${scene.key}`)} className="absolute inset-0 -z-10">
        {SHOWCASE_SCENES.map((item, index) => (
          <video
            key={item.key}
            ref={(node) => {
              videos.current[index] = node;
            }}
            src={item.video}
            poster={item.poster}
            muted
            loop
            playsInline
            preload={index === active ? "auto" : "none"}
            aria-hidden="true"
            tabIndex={-1}
            className={cn(
              "absolute inset-0 size-full object-cover transition-opacity duration-1000 ease-out",
              index === active ? "opacity-100" : "opacity-0",
            )}
          />
        ))}
        {/* Darkening for legibility: strongest behind the text, and towards the bottom. */}
        <div className="absolute inset-0 bg-linear-to-r from-[oklch(0.12_0.012_258/0.94)] via-[oklch(0.12_0.012_258/0.7)] to-[oklch(0.12_0.012_258/0.2)]" />
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-[oklch(0.12_0.012_258)] via-[oklch(0.12_0.012_258/0.6)] to-transparent" />
        <div className="absolute inset-0 shade [--shade-at:0%_100%] [--shade-size:70%_80%] [--shade-strength:22%] [--shade:var(--frame-light)]" />
      </div>

      <div className="page-container flex min-h-[min(calc(100svh-4rem),46rem)] flex-col justify-end gap-10 pt-20 pb-10 sm:pt-28 sm:pb-12 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
        <div className="hero-copy max-w-2xl">
          <p
            aria-hidden="true"
            className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-sm font-semibold backdrop-blur-sm"
          >
            <span className="size-2 rounded-full bg-(--frame-light)" />
            {t(`scenes.${scene.key}`)}
          </p>
          {children}
        </div>

        <div className="flex w-full shrink-0 items-end gap-3 lg:w-auto">
          <div role="group" aria-label={t("choose")} className="grid flex-1 grid-cols-3 gap-2 sm:gap-3 lg:w-[30rem]">
            {SHOWCASE_SCENES.map((item, index) => {
              const current = index === active;
              return (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={current}
                  onClick={() => show(index)}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border bg-white/5 text-start backdrop-blur-sm transition-[border-color] outline-none focus-visible:ring-3 focus-visible:ring-white/80",
                    current ? "border-primary" : "border-white/15 hover:border-white/40",
                  )}
                >
                  <Image
                    src={item.poster}
                    alt=""
                    width={320}
                    height={180}
                    sizes="(min-width: 1024px) 10rem, 33vw"
                    className={cn(
                      "aspect-video w-full object-cover transition-opacity duration-300",
                      current ? "opacity-100" : "opacity-60 group-hover:opacity-90",
                    )}
                  />
                  <span className="block truncate px-2.5 py-2 text-xs font-semibold sm:text-sm">
                    {t(`scenes.${item.key}`)}
                  </span>
                  {current && motionAllowed ? (
                    <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-white/15">
                      <span
                        key={cycle}
                        onAnimationEnd={() => show((active + 1) % SHOWCASE_SCENES.length)}
                        className="hero-progress block h-full bg-primary"
                        style={{ animationPlayState: playing ? "running" : "paused" }}
                      />
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {motionAllowed ? (
            <button
              type="button"
              onClick={() => setPaused((value) => !value)}
              aria-label={paused ? t("play") : t("pause")}
              className="mb-1 grid size-12 shrink-0 place-items-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-colors outline-none hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-white/80"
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
    </section>
  );
}
