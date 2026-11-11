/**
 * Videos shown on the home page. Real footage from Pexels (Pexels License: free
 * for commercial use, no attribution required; not resold as-is). Chosen without
 * visible club crests, sponsors, broadcasters, brands or film titles, so nothing
 * suggests rights to particular matches, leagues, films or series. Sources and
 * authors: docs/media.md.
 *
 * Files live in /public/media: H.264 MP4 without sound (hero 1920×1080, row tiles
 * 854×480) plus a JPEG poster each.
 */
export const SHOWCASE_SCENES = [
  { key: "football", video: "/media/football.mp4", poster: "/media/football.jpg", light: "var(--light-pitch)" },
  { key: "basketball", video: "/media/basketball.mp4", poster: "/media/basketball.jpg", light: "var(--light-arena)" },
  { key: "cinema", video: "/media/cinema.mp4", poster: "/media/cinema.jpg", light: "var(--light-cinema)" },
] as const;

export type ShowcaseSceneKey = (typeof SHOWCASE_SCENES)[number]["key"];

const tile = <const Key extends string>(row: string, key: Key) => ({
  key,
  video: `/media/tiles/${row}-${key}.mp4`,
  poster: `/media/tiles/${row}-${key}.jpg`,
});

/** Rows of video tiles under the hero, like a streaming app's home screen. */
export const CONTENT_ROWS = [
  {
    key: "football",
    light: "var(--light-pitch)",
    tiles: [
      tile("football", "night-kick"),
      tile("football", "on-the-ball"),
      tile("football", "penalty"),
      tile("football", "corner"),
      tile("football", "indoor"),
    ],
  },
  {
    key: "basketball",
    light: "var(--light-arena)",
    tiles: [
      tile("basketball", "dunk"),
      tile("basketball", "street"),
      tile("basketball", "layup"),
      tile("basketball", "above"),
      tile("basketball", "friends"),
    ],
  },
  {
    key: "cinema",
    light: "var(--light-cinema)",
    tiles: [
      tile("cinema", "big-screen"),
      tile("cinema", "movie-night"),
      tile("cinema", "front-row"),
      tile("cinema", "series-home"),
    ],
  },
] as const;
