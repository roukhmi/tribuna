"use client";

import { useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type WatchCardView = { key: string; video: string; poster: string; light: string; title: string; text: string };

/**
 * Category cards (football, basketball, cinema): a still picture that comes to
 * life while the pointer is over it. Nothing plays on its own, and nothing plays
 * for visitors who prefer reduced motion. Videos load only when first played.
 */
export function WatchCards({ items }: { items: readonly WatchCardView[] }) {
  return (
    <ul className="grid gap-5 md:grid-cols-3">
      {items.map((item) => (
        <WatchCard key={item.key} item={item} />
      ))}
    </ul>
  );
}

function WatchCard({ item }: { item: WatchCardView }) {
  const video = useRef<HTMLVideoElement>(null);

  const start = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.current?.play().catch(() => {});
  };
  const stop = () => video.current?.pause();

  return (
    <li
      onMouseEnter={start}
      onMouseLeave={stop}
      className={cn(
        "group reveal relative overflow-hidden rounded-3xl border border-white/10 bg-black shadow-xl shadow-black/10",
        "dark:shadow-black/40",
      )}
      style={{ "--shade": item.light } as CSSProperties}
    >
      <div className="relative aspect-[4/3] sm:aspect-video md:aspect-[4/5] lg:aspect-[4/3]">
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
        <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/35 to-transparent" />
        <div className="absolute inset-0 shade [--shade-at:0%_100%] [--shade-size:90%_70%] [--shade-strength:30%]" />
        <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-6">
          <h3 className="text-2xl font-bold tracking-tight">{item.title}</h3>
          <p className="mt-1 text-white/85">{item.text}</p>
        </div>
      </div>
    </li>
  );
}
