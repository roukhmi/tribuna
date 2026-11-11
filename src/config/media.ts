/**
 * Videos shown on the home page. Real footage from Pexels (Pexels License: free
 * for commercial use, no attribution required; not resold as-is). Chosen without
 * visible club crests, sponsors, broadcasters or film titles, so nothing suggests
 * rights to specific matches or films. Sources and authors: docs/media.md.
 *
 * Files live in /public/media: H.264 MP4 without sound (hero 1920×1080, cards
 * 960×540) plus a JPEG poster each.
 */
export const SHOWCASE_SCENES = [
  { key: "football", video: "/media/football.mp4", poster: "/media/football.jpg", light: "var(--light-pitch)" },
  { key: "basketball", video: "/media/basketball.mp4", poster: "/media/basketball.jpg", light: "var(--light-arena)" },
  { key: "cinema", video: "/media/cinema.mp4", poster: "/media/cinema.jpg", light: "var(--light-cinema)" },
] as const;

export type ShowcaseSceneKey = (typeof SHOWCASE_SCENES)[number]["key"];

export const WATCH_CARDS = [
  {
    key: "football",
    video: "/media/football-card.mp4",
    poster: "/media/football-card.jpg",
    light: "var(--light-pitch)",
  },
  {
    key: "basketball",
    video: "/media/basketball-card.mp4",
    poster: "/media/basketball-card.jpg",
    light: "var(--light-arena)",
  },
  { key: "cinema", video: "/media/cinema-card.mp4", poster: "/media/cinema-card.jpg", light: "var(--light-cinema)" },
] as const;
