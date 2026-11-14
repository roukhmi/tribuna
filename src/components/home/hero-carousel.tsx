"use client";

import { Info, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SLIDE_MS = 9000;

export type HeroSlideView = {
  key: string;
  poster: string;
  video?: string;
  tag: string;
  title: ReactNode;
  meta: readonly string[];
  text: string;
};

type HeroCarouselProps = {
  /** The page's h1 (read by screen readers and search engines; the slides carry h2s). */
  heading: string;
  slides: readonly HeroSlideView[];
  /** Lowest monthly equivalent, shown in a floating chip on wide screens. */
  priceChip: { label: string; price: string; note: string } | null;
  labels: {
    carousel: string;
    slides: readonly string[];
    pause: string;
    play: string;
    seePlans: string;
    howItWorks: string;
  };
};

/**
 * Full-bleed rotating feature: one slide every 9 seconds, with a progress bar per
 * slide. It never moves for visitors who prefer reduced motion, stops while off
 * screen or in a background tab, and can be paused. Only the visible slide's clip
 * plays; the others are not downloaded until their turn.
 */
export function HeroCarousel({ heading, slides, priceChip, labels }: HeroCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [onScreen, setOnScreen] = useState(true);
  const root = useRef<HTMLElement>(null);
  const videos = useRef(new Map<number, HTMLVideoElement>());
  // Time left on the current slide, so pausing and resuming continues where it stopped.
  const remaining = useRef(SLIDE_MS);
  const restart = useRef(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    let inView = true;
    const update = () => setOnScreen(inView && !document.hidden);
    const observer = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? true;
        update();
      },
      { threshold: 0.25 },
    );
    observer.observe(element);
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const running = !paused && !reduced && onScreen;

  useEffect(() => {
    if (!running) return;
    const startedAt = performance.now();
    const timer = window.setTimeout(() => {
      restart.current = true;
      setIndex((current) => (current + 1) % slides.length);
    }, remaining.current);
    return () => {
      window.clearTimeout(timer);
      if (restart.current) {
        restart.current = false;
        remaining.current = SLIDE_MS;
      } else {
        remaining.current = Math.max(0, remaining.current - (performance.now() - startedAt));
      }
    };
  }, [running, index, slides.length]);

  useEffect(() => {
    videos.current.forEach((video, slide) => {
      if (slide === index && running) video.play().catch(() => {});
      else video.pause();
    });
  }, [index, running]);

  function goTo(slide: number) {
    if (slide === index) return;
    restart.current = true;
    setIndex(slide);
  }

  return (
    <section
      ref={root}
      aria-roledescription="carousel"
      aria-label={labels.carousel}
      className="relative -mt-18 h-[min(92vh,55rem)] min-h-[40rem] overflow-hidden"
    >
      <h1 className="sr-only">{heading}</h1>

      {slides.map((slide, slideIndex) => {
        const active = slideIndex === index;
        return (
          <div
            key={slide.key}
            className="hero-slide"
            data-active={active ? "" : undefined}
            role="group"
            aria-roledescription="slide"
            aria-label={labels.slides[slideIndex]}
            aria-hidden={!active}
            inert={!active}
          >
            <div className="hero-media absolute -inset-[4%]" data-video={slide.video ? "" : undefined}>
              {/* eslint-disable-next-line @next/next/no-img-element -- full-bleed decorative poster, sized by CSS */}
              <img
                src={slide.poster}
                alt=""
                className="absolute inset-0 size-full object-cover"
                loading={slideIndex === 0 ? "eager" : "lazy"}
                fetchPriority={slideIndex === 0 ? "high" : undefined}
              />
              {slide.video && !reduced ? (
                <video
                  ref={(node) => {
                    if (node) videos.current.set(slideIndex, node);
                    else videos.current.delete(slideIndex);
                  }}
                  src={slide.video}
                  muted
                  loop
                  playsInline
                  preload={active ? "auto" : "none"}
                  onPlaying={(event) => event.currentTarget.setAttribute("data-ready", "")}
                  className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-1000 data-ready:opacity-100"
                />
              ) : null}
            </div>
            <div aria-hidden="true" className="hero-shade absolute inset-0" />

            <div className="absolute inset-x-0 bottom-[14%] z-2 sm:bottom-[17%]">
              <div className="wide-container">
                <div className="hero-copy max-w-[40rem]">
                  <span className="inline-flex items-center gap-2 rounded-md bg-primary px-2.5 py-1 text-xs leading-4 font-extrabold tracking-[0.1em] text-primary-foreground uppercase">
                    {slide.tag}
                  </span>
                  <h2 className="my-4.5 display text-[clamp(3.25rem,7.2vw,7rem)] leading-[0.88] font-black tracking-[-0.01em] [&_em]:text-primary [&_em]:not-italic">
                    {slide.title}
                  </h2>
                  <ul className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[0.9375rem] font-semibold text-muted-foreground">
                    {slide.meta.map((item, metaIndex) => (
                      <li
                        key={item}
                        className={cn(
                          "flex items-center gap-4",
                          metaIndex === 0 && "text-primary",
                          metaIndex > 0 && "before:size-1 before:rounded-full before:bg-subtle before:content-['']",
                        )}
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="mb-7 max-w-[34rem] text-lg leading-7 text-[#cfd5dd]">{slide.text}</p>
                  <div className="flex flex-wrap gap-3">
                    <a href="#plans" className={buttonVariants({ size: "xl" })}>
                      <Play aria-hidden="true" className="fill-current" />
                      {labels.seePlans}
                    </a>
                    <a href="#how-it-works" className={buttonVariants({ variant: "glass", size: "xl" })}>
                      <Info aria-hidden="true" />
                      {labels.howItWorks}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {priceChip ? (
        <div className="price-chip absolute top-30 right-[4vw] z-3 hidden rounded-2xl border border-white/10 bg-card/72 px-5 py-4 text-right backdrop-blur-[14px] lg:block">
          <p className="text-xs font-bold tracking-[0.1em] text-muted-foreground uppercase">{priceChip.label}</p>
          <p className="display text-[2.75rem] leading-none font-extrabold text-primary">{priceChip.price}</p>
          <p className="mt-1 text-sm text-muted-foreground">{priceChip.note}</p>
        </div>
      ) : null}

      <div
        className="absolute inset-x-[4vw] bottom-[5%] z-3 flex items-center justify-between gap-4 sm:bottom-[17%] sm:left-auto sm:flex-col sm:items-end"
        data-paused={running ? undefined : ""}
        style={{ "--slide-duration": `${SLIDE_MS}ms` } as CSSProperties}
      >
        <button
          type="button"
          onClick={() => setPaused((value) => !value)}
          aria-label={paused ? labels.play : labels.pause}
          aria-pressed={paused}
          className="order-2 grid size-11 place-items-center rounded-full border-2 border-white/35 bg-background/45 backdrop-blur-sm transition-colors outline-none hover:border-white focus-visible:ring-3 focus-visible:ring-ring/60 sm:order-1"
        >
          {paused ? (
            <Play aria-hidden="true" className="size-4.5 fill-current" />
          ) : (
            <Pause aria-hidden="true" className="size-4.5 fill-current" />
          )}
        </button>
        <div className="order-1 flex gap-2 sm:order-2">
          {slides.map((slide, slideIndex) => (
            <button
              key={slide.key}
              type="button"
              onClick={() => goTo(slideIndex)}
              aria-label={labels.slides[slideIndex]}
              aria-current={slideIndex === index ? "true" : undefined}
              data-active={slideIndex === index ? "" : undefined}
              className="relative h-6 w-11 outline-none before:absolute before:inset-x-0 before:top-1/2 before:h-1 before:-translate-y-1/2 before:rounded-full before:bg-white/20 focus-visible:ring-3 focus-visible:ring-ring/60"
            >
              <span
                aria-hidden="true"
                className="hero-dot-bar absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-primary"
              />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
