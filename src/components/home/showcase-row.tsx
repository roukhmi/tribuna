"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type ShowcaseCardView = { key: string; caption: string; poster: string; video?: string };

type ShowcaseRowProps = {
  id: string;
  title: string;
  cards: readonly ShowcaseCardView[];
  labels: { region: string; previous: string; next: string; included: string };
};

/** Starts a card's clip after a short hover (mouse only, never with reduced motion). */
function useHoverPreview(video?: string) {
  const [playing, setPlaying] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const start = () => {
    if (!video || window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
    timer.current = window.setTimeout(() => setPlaying(true), 450);
  };
  const stop = () => {
    window.clearTimeout(timer.current);
    setPlaying(false);
  };
  return { playing, start, stop };
}

function ShowcaseCard({ card, included }: { card: ShowcaseCardView; included: string }) {
  const preview = useHoverPreview(card.video);
  return (
    <li
      className="row-card relative aspect-video w-[clamp(13.75rem,19vw,18.75rem)] shrink-0 snap-start overflow-hidden rounded-[0.625rem] bg-card"
      onMouseEnter={preview.start}
      onMouseLeave={preview.stop}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- small decorative poster */}
      <img src={card.poster} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      {preview.playing && card.video ? (
        <video
          src={card.video}
          muted
          loop
          playsInline
          autoPlay
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/85 to-transparent to-60%" />
      <span className="absolute inset-x-3.5 bottom-3 z-1">
        <span className="block display text-[1.375rem] leading-none font-extrabold">{card.caption}</span>
        <span className="mt-1.5 block text-xs font-semibold text-primary">{included}</span>
      </span>
    </li>
  );
}

/**
 * One row of pictures, scrolled sideways like a streaming catalogue: swipe on
 * phones, arrows on desktop, arrow keys once the row has focus. The pictures
 * illustrate the category; they are not links to programmes.
 */
export function ShowcaseRow({ id, title, cards, labels }: ShowcaseRowProps) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const element = track.current;
    if (!element) return;
    const max = element.scrollWidth - element.clientWidth;
    setEdges({ start: element.scrollLeft <= 4, end: element.scrollLeft >= max - 4 });
  }, []);

  useEffect(() => {
    measure();
    const element = track.current;
    if (!element) return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [measure]);

  function scroll(direction: 1 | -1) {
    const element = track.current;
    if (!element) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    element.scrollBy({ left: direction * element.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  }

  const arrow =
    "absolute inset-y-0 z-20 hidden w-[4vw] min-w-11 place-items-center bg-background/55 opacity-0 transition-opacity outline-none group-hover/row:opacity-100 focus-visible:opacity-100 focus-visible:ring-3 focus-visible:ring-ring/60 disabled:invisible md:grid [&_svg]:size-7 [&_svg]:transition-transform hover:[&_svg]:scale-125";

  return (
    <div className="reveal mb-11">
      <h3 id={id} className="mb-1 display text-[1.875rem] leading-none font-extrabold">
        {title}
      </h3>
      <div className="group/row relative">
        <button
          type="button"
          onClick={() => scroll(-1)}
          disabled={edges.start}
          aria-label={labels.previous}
          className={cn(arrow, "-left-[4vw]")}
        >
          <ChevronLeft aria-hidden="true" />
        </button>
        <div
          ref={track}
          onScroll={measure}
          // A scrollable region must be reachable with the keyboard (arrow keys scroll it).
          tabIndex={0}
          role="region"
          aria-label={labels.region}
          className="-mx-[4vw] no-scrollbar snap-x snap-mandatory scroll-px-[4vw] overflow-x-auto px-[4vw] py-4.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:ring-inset"
        >
          <ul className="flex gap-3">
            {cards.map((card) => (
              <ShowcaseCard key={card.key} card={card} included={labels.included} />
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={() => scroll(1)}
          disabled={edges.end}
          aria-label={labels.next}
          className={cn(arrow, "-right-[4vw]")}
        >
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
