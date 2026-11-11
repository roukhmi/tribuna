"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type ContentTileView = { key: string; video: string; poster: string; title: string };
export type ContentRowView = { key: string; title: string; light: string; tiles: ContentTileView[] };

/**
 * Streaming-style rows: a title and a horizontal strip of video tiles.
 *
 *  • Tiles grow and play under the pointer (after a short pause, so sweeping across
 *    a row does not start every video), or when tapped / activated with the
 *    keyboard — each tile is a play/pause button. Nothing starts on its own.
 *  • Arrow buttons scroll a row on wide screens; phones swipe (scroll snapping).
 *  • Videos load only when first played (preload="none" + poster).
 */
export function ContentRows({ rows }: { rows: readonly ContentRowView[] }) {
  return (
    <div className="space-y-10 sm:space-y-12">
      {rows.map((row) => (
        <ContentRow key={row.key} row={row} />
      ))}
    </div>
  );
}

function ContentRow({ row }: { row: ContentRowView }) {
  const t = useTranslations("Home.rows");
  const trackId = useId();
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const node = track.current;
    if (!node) return;
    // scrollLeft is negative in right-to-left layouts: compare absolute values.
    const position = Math.abs(node.scrollLeft);
    setEdges({ start: position < 8, end: position + node.clientWidth >= node.scrollWidth - 8 });
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const scrollBy = (direction: 1 | -1) => {
    const node = track.current;
    if (!node) return;
    const rtl = getComputedStyle(node).direction === "rtl" ? -1 : 1;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollBy({ left: direction * rtl * node.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };

  const arrow =
    "absolute top-1/2 z-20 hidden size-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/65 text-white shadow-lg backdrop-blur-sm transition-[opacity,background-color] outline-none hover:bg-black/85 focus-visible:ring-3 focus-visible:ring-white/80 disabled:pointer-events-none disabled:opacity-0 md:grid";

  return (
    <section aria-labelledby={`${trackId}-title`} className="reveal" style={{ "--shade": row.light } as CSSProperties}>
      <h3 id={`${trackId}-title`} className="flex items-center gap-2.5 text-2xl font-bold tracking-tight">
        <span aria-hidden="true" className="h-6 w-1.5 rounded-full bg-(--shade)" />
        {row.title}
      </h3>
      <div className="group/row relative mt-3">
        <button
          type="button"
          onClick={() => scrollBy(-1)}
          disabled={edges.start}
          aria-label={t("previous", { row: row.title })}
          aria-controls={trackId}
          className={cn(arrow, "-start-3 lg:-start-5")}
        >
          <ChevronLeft aria-hidden="true" className="size-6 rtl:-scale-x-100" />
        </button>
        <ul
          id={trackId}
          ref={track}
          onScroll={measure}
          className="-mx-4 flex snap-x snap-mandatory scroll-px-4 [scrollbar-width:none] gap-3 overflow-x-auto overscroll-x-contain px-4 py-5 sm:-mx-6 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:-mx-2 lg:scroll-px-2 lg:px-2 [&::-webkit-scrollbar]:hidden"
        >
          {row.tiles.map((tile, index) => (
            <ContentTile
              key={tile.key}
              tile={tile}
              origin={index === 0 ? "start" : index === row.tiles.length - 1 ? "end" : "center"}
            />
          ))}
        </ul>
        <button
          type="button"
          onClick={() => scrollBy(1)}
          disabled={edges.end}
          aria-label={t("next", { row: row.title })}
          aria-controls={trackId}
          className={cn(arrow, "-end-3 lg:-end-5")}
        >
          <ChevronRight aria-hidden="true" className="size-6 rtl:-scale-x-100" />
        </button>
      </div>
    </section>
  );
}

function ContentTile({ tile, origin }: { tile: ContentTileView; origin: "start" | "center" | "end" }) {
  const t = useTranslations("Home.rows");
  const video = useRef<HTMLVideoElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    video.current
      ?.play()
      .then(() => setPlaying(true))
      .catch(() => {});
  };
  const pause = () => {
    window.clearTimeout(hoverTimer.current);
    video.current?.pause();
    setPlaying(false);
  };
  const hoverPlay = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(play, 250);
  };

  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  return (
    <li
      onMouseEnter={hoverPlay}
      onMouseLeave={pause}
      className={cn(
        "group/tile relative w-[78vw] shrink-0 snap-start sm:w-[21rem] lg:w-[23rem]",
        "transition-transform duration-300 ease-out focus-within:z-10 focus-within:scale-[1.07] hover:z-10 hover:scale-[1.07]",
        origin === "start"
          ? "origin-left rtl:origin-right"
          : origin === "end"
            ? "origin-right rtl:origin-left"
            : "origin-center",
      )}
    >
      <div className="relative aspect-video overflow-hidden rounded-2xl bg-black shadow-lg ring-1 ring-white/10 transition-shadow duration-300 group-hover/tile:shadow-2xl group-hover/tile:shadow-black/50">
        <video
          ref={video}
          src={tile.video}
          poster={tile.poster}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 bg-(--shade) transition-transform duration-500 group-hover/tile:scale-x-100" />
        <button
          type="button"
          onClick={() => (playing ? pause() : play())}
          aria-label={playing ? t("pause", { title: tile.title }) : t("play", { title: tile.title })}
          className="absolute inset-0 rounded-2xl outline-none focus-visible:ring-4 focus-visible:ring-white/80 focus-visible:ring-inset"
        >
          <span
            aria-hidden="true"
            className="absolute end-3 top-3 grid size-10 place-items-center rounded-full border border-white/25 bg-black/50 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 group-focus-within/tile:opacity-100 group-hover/tile:opacity-100"
          >
            {playing ? (
              <Pause className="size-4 fill-current" />
            ) : (
              <Play className="size-4 translate-x-px fill-current" />
            )}
          </span>
        </button>
        <p className="pointer-events-none absolute inset-x-0 bottom-0 p-4 text-lg font-semibold text-white">
          {tile.title}
        </p>
      </div>
    </li>
  );
}
