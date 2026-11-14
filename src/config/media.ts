/**
 * Pictures and clips of the home page. Real footage from Pexels (Pexels License:
 * free for commercial use, no attribution required; not resold as-is), with
 * unknown players and audiences only: no famous people (their image rights would
 * need a contract), no club crests, sponsors, broadcasters, brands or film titles.
 * Sources and authors: docs/media.md.
 *
 * Captions are illustrations of a category (messages Home.rows.*), never titles of
 * real matches or films: those can be added only with the providers' material.
 * Posters are JPEG (640×360 or 854×480); clips are 854×480 H.264 loops without sound.
 */
export type MediaItem = { poster: string; video?: string };

const tile = (name: string): MediaItem => ({ poster: `/media/tiles/${name}.jpg` });
const still = (name: string): MediaItem => ({ poster: `/media/wall/${name}.jpg` });
const moving = (name: string): MediaItem => ({
  poster: `/media/tiles/${name}.jpg`,
  video: `/media/tiles/${name}.mp4`,
});

/** Hero slides, in order. Texts: messages Home.hero.slides.<key>. */
export const HERO_SLIDES = [
  { key: "football", media: moving("football-night-kick") },
  { key: "cinema", media: moving("cinema-big-screen") },
  { key: "basketball", media: tile("basketball-dunk") },
  { key: "season", media: moving("football-on-the-ball") },
] as const;

export type HeroSlideKey = (typeof HERO_SLIDES)[number]["key"];

/** Rows of pictures under the hero. Captions: messages Home.rows.<row>.cards.<card>. */
export const SHOWCASE_ROWS = [
  {
    key: "football",
    cards: [
      { key: "aerialPitch", media: still("football-aerial-pitch") },
      { key: "duel", media: still("football-duel") },
      { key: "nightKick", media: moving("football-night-kick") },
      { key: "penalty", media: tile("football-penalty") },
      { key: "keeper", media: still("football-keeper") },
      { key: "corner", media: tile("football-corner") },
      { key: "onTheBall", media: moving("football-on-the-ball") },
      { key: "sprint", media: still("football-sprint") },
    ],
  },
  {
    key: "films",
    cards: [
      { key: "bigScreen", media: moving("cinema-big-screen") },
      { key: "movieNight", media: tile("cinema-movie-night") },
      { key: "sofa", media: tile("cinema-series-home") },
      { key: "frontRow", media: tile("cinema-front-row") },
    ],
  },
  {
    key: "basketball",
    cards: [
      { key: "dunk", media: tile("basketball-dunk") },
      { key: "street", media: tile("basketball-street") },
      { key: "layup", media: tile("basketball-layup") },
    ],
  },
] as const;

export type ShowcaseRowKey = (typeof SHOWCASE_ROWS)[number]["key"];

/** The TV in the "devices" section cycles through these; the phone shows the last one. */
export const DEVICE_SCREENS = {
  tv: [
    { row: "football", media: still("football-aerial-match") },
    { row: "films", media: tile("cinema-movie-night") },
    { row: "basketball", media: tile("basketball-street") },
  ],
  phone: tile("basketball-layup"),
} as const;

/** The closing wall of pictures behind the sign-up call to action. */
export const WALL_POSTERS: readonly string[] = [
  still("football-aerial-pitch"),
  tile("football-night-kick"),
  tile("cinema-big-screen"),
  still("football-duel"),
  tile("basketball-dunk"),
  tile("football-penalty"),
  still("football-keeper"),
  tile("football-corner"),
  still("football-aerial-match"),
  tile("cinema-movie-night"),
  tile("football-on-the-ball"),
  still("football-sprint"),
  tile("cinema-series-home"),
  still("football-shot"),
  still("football-night-run"),
  tile("basketball-street"),
  still("football-aerial-goal"),
  tile("cinema-front-row"),
  tile("football-indoor"),
  still("football-corner-run"),
  still("football-pitch"),
  still("football-aerial-box"),
  tile("basketball-layup"),
].map((item) => item.poster);
