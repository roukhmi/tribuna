"use client";

import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type WatchCardView = { key: string; video: string; poster: string; light: string; title: string; text: string };

/**
 * Big category cards (football, basketball, cinema), laid out like a streaming
 * app: one large featured card and two beside it. Each is a still picture that
 * plays its video under the pointer, or when tapped / activated with the keyboard
 * (the card is a play/pause button). Nothing starts on its own; videos load only
 * when first played.
 */
export function WatchCards({ items }: { items: readonly WatchCardView[] }) {
  return (
    <ul className="grid gap-4 sm:gap-5 lg:h-[38rem] lg:grid-cols-3 lg:grid-rows-2">
      {items.map((item, index) => (
        <WatchCard key={item.key} item={item} featured={index === 0} />
      ))}
    </ul>
  );
}

function WatchCard({ item, featured }: { item: WatchCardView; featured: boolean }) {
  const t = useTranslations("Home.watch");
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    video.current
      ?.play()
      .then(() => setPlaying(true))
      .catch(() => {});
  };
  const pause = () => {
    video.current?.pause();
    setPlaying(false);
  };
  const hoverPlay = () => {
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) play();
  };

  return (
    <li
      onMouseEnter={hoverPlay}
      onMouseLeave={pause}
      className={cn(
        "group reveal relative overflow-hidden rounded-3xl border border-white/10 bg-black shadow-xl shadow-black/10 dark:shadow-black/40",
        featured && "lg:col-span-2 lg:row-span-2",
      )}
      style={{ "--shade": item.light } as CSSProperties}
    >
      <div className="relative aspect-video h-full lg:aspect-auto">
        <video
          ref={video}
          src={item.video}
          poster={item.poster}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />
        <div className="absolute inset-0 shade [--shade-at:0%_100%] [--shade-size:90%_70%] [--shade-strength:30%]" />

        <button
          type="button"
          onClick={() => (playing ? pause() : play())}
          aria-label={playing ? t("pause", { title: item.title }) : t("play", { title: item.title })}
          className="absolute inset-0 rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-white/80 focus-visible:ring-inset"
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute end-4 top-4 grid place-items-center rounded-full border border-white/25 bg-black/45 text-white backdrop-blur-sm transition-transform duration-300 group-hover:scale-110",
              featured ? "size-14" : "size-11",
            )}
          >
            {playing ? (
              <Pause className={cn("fill-current", featured ? "size-6" : "size-5")} />
            ) : (
              <Play className={cn("translate-x-px fill-current", featured ? "size-6" : "size-5")} />
            )}
          </span>
        </button>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
          <h3 className={cn("font-bold tracking-tight", featured ? "text-3xl sm:text-5xl" : "text-2xl sm:text-3xl")}>
            {item.title}
          </h3>
          <p className={cn("mt-2 text-white/85", featured ? "text-lg sm:text-xl" : "text-base")}>{item.text}</p>
        </div>
      </div>
    </li>
  );
}
