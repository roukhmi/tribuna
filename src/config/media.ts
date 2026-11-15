/**
 * Pictures and clips of the home page. Real footage from Pexels (Pexels License:
 * free for commercial use, no attribution required; not resold as-is), with
 * unknown players and audiences only: no famous people (their image rights would
 * need a contract), no club crests, sponsors, broadcasters, brands or film titles.
 * Sources and authors: docs/media.md.
 *
 * Captions are illustrations of a category (messages Home.rows.*), never titles of
 * real matches or films: those can be added only with the providers' material.
 * Hero: 1920×1080 H.264 loops without sound + 1920px posters (public/media/hero).
 * Rows: JPEG posters (640×360 or 854×480) with 640×360 clips played on hover.
 */
export type MediaItem = { poster: string; video?: string };

const tile = (name: string): MediaItem => ({ poster: `/media/tiles/${name}.jpg` });
const still = (name: string): MediaItem => ({ poster: `/media/wall/${name}.jpg` });
const moving = (name: string): MediaItem => ({
  poster: `/media/tiles/${name}.jpg`,
  video: `/media/tiles/${name}.mp4`,
});
const movingStill = (name: string): MediaItem => ({
  poster: `/media/wall/${name}.jpg`,
  video: `/media/wall/${name}.mp4`,
});
const hero = (name: string): MediaItem => ({
  poster: `/media/hero/${name}.jpg`,
  video: `/media/hero/${name}.mp4`,
});

/** Hero slides, in order. Texts: messages Home.hero.slides.<key>. */
export const HERO_SLIDES = [
  { key: "football", media: hero("football") },
  { key: "cinema", media: hero("cinema") },
  { key: "basketball", media: hero("basketball") },
  { key: "season", media: hero("season") },
] as const;

export type HeroSlideKey = (typeof HERO_SLIDES)[number]["key"];

/** Rows of pictures under the hero. Captions: messages Home.rows.<row>.cards.<card>. */
export const SHOWCASE_ROWS = [
  {
    key: "football",
    cards: [
      { key: "aerialPitch", media: movingStill("football-aerial-pitch") },
      { key: "duel", media: movingStill("football-duel") },
      { key: "nightKick", media: moving("football-night-kick") },
      { key: "penalty", media: moving("football-penalty") },
      { key: "keeper", media: movingStill("football-keeper") },
      { key: "corner", media: moving("football-corner") },
      { key: "onTheBall", media: moving("football-on-the-ball") },
      { key: "sprint", media: movingStill("football-sprint") },
    ],
  },
  {
    key: "matchNight",
    cards: [
      { key: "unison", media: moving("fans-unison") },
      { key: "fireworks", media: moving("fireworks-stadium") },
      { key: "wigs", media: moving("fans-wigs") },
      { key: "atHome", media: moving("fans-at-home") },
      { key: "sign", media: moving("fans-sign") },
      { key: "skyburst", media: moving("fireworks-roof") },
    ],
  },
  {
    key: "films",
    cards: [
      { key: "audience3d", media: moving("cinema-3d-audience") },
      { key: "redSeats", media: moving("cinema-red-seats") },
      { key: "glasses", media: moving("cinema-glasses") },
      { key: "spellbound", media: moving("cinema-spellbound") },
      { key: "bigScreen", media: moving("cinema-big-screen") },
      { key: "movieNight", media: moving("cinema-movie-night") },
      { key: "sofa", media: moving("cinema-series-home") },
      { key: "frontRow", media: moving("cinema-front-row") },
    ],
  },
  {
    key: "basketball",
    cards: [
      { key: "dunk", media: moving("basketball-dunk") },
      { key: "street", media: moving("basketball-street") },
      { key: "layup", media: moving("basketball-layup") },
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
  tile("fans-unison"),
  tile("fireworks-stadium"),
  tile("cinema-3d-audience"),
  tile("fans-wigs"),
  tile("cinema-red-seats"),
  tile("fireworks-roof"),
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
