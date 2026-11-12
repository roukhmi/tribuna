/**
 * Images and videos of the home page's background wall. Real footage from Pexels
 * (Pexels License: free for commercial use, no attribution required; not resold
 * as-is), with unknown players and audiences only: no famous people (their image
 * rights would need a contract), no club crests, sponsors, broadcasters, brands or
 * film titles. Sources and authors: docs/media.md.
 *
 * Mostly football, some cinema, a little basketball. Posters are JPEG (640×360 or
 * 854×480); the few moving tiles are 854×480 H.264 loops without sound.
 */
type WallTile = { poster: string; video?: string };

const tile = (name: string): WallTile => ({ poster: `/media/tiles/${name}.jpg` });
const still = (name: string): WallTile => ({ poster: `/media/wall/${name}.jpg` });
const moving = (name: string): WallTile => ({
  poster: `/media/tiles/${name}.jpg`,
  video: `/media/tiles/${name}.mp4`,
});

/** 24 tiles, laid out 6 per row on wide screens (the wall repeats them to fill the frame). */
export const WALL_TILES: readonly WallTile[] = [
  still("football-aerial-pitch"),
  moving("football-night-kick"),
  moving("cinema-big-screen"),
  still("football-duel"),
  tile("basketball-dunk"),
  tile("football-penalty"),

  still("football-keeper"),
  tile("football-corner"),
  still("football-aerial-match"),
  tile("cinema-movie-night"),
  moving("football-on-the-ball"),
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
  tile("football-night-kick"),
  still("football-aerial-box"),
  tile("basketball-layup"),
];
