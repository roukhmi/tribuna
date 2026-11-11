import { useId, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import "./scenes.css";

/**
 * Original illustrated scenes for the animated preview: generic sport and cinema
 * moments drawn in SVG. No footage, no real teams, players, logos, channels or
 * films — nothing that suggests rights the business has not shown to have.
 * All share a 16:9 canvas (320 × 180) and animate with CSS (scenes.module.css).
 */
/** Class names from scenes.css. */
export const sceneClass = {
  root: "scene-root",
  ball: "scene-ball",
  spin: "scene-spin",
  rally: "scene-rally",
  rallyShadow: "scene-rallyShadow",
  dash: "scene-dash",
  car: "scene-car",
  wing: "scene-wing",
  kenBurns: "scene-kenBurns",
  paused: "scene-paused",
  flash: "scene-flash",
  twinkle: "scene-twinkle",
  pan: "scene-pan",
  driftA: "scene-driftA",
  driftB: "scene-driftB",
  driftC: "scene-driftC",
  stride: "scene-stride",
  shotX: "scene-shotX",
  shotY: "scene-shotY",
  jump: "scene-jump",
  jumpLate: "scene-jumpLate",
  net: "scene-net",
  shuffle: "scene-shuffle",
  shuffleFar: "scene-shuffleFar",
  sunset: "scene-sunset",
  parallaxFar: "scene-parallaxFar",
  parallaxMid: "scene-parallaxMid",
  parallaxNear: "scene-parallaxNear",
  birds: "scene-birds",
  progress: "scene-progress",
} as const;

export const SCENES = ["football", "basketball", "tennis", "cinema"] as const;
export type SceneName = (typeof SCENES)[number];

type SceneProps = {
  /** When false the scene is frozen (thumbnails, hidden scenes, paused preview). */
  running: boolean;
  className?: string;
};

/** Unique ids per rendered scene, so a scene can appear twice on one page. */
function useIds<const T extends string>(...names: T[]): Record<T, string> {
  const base = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  return Object.fromEntries(names.map((name) => [name, `${base}-${name}`])) as Record<T, string>;
}

const delay = (seconds: number): CSSProperties => ({ animationDelay: `${seconds}s` });

function Canvas({ running, className, children }: SceneProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={cn(sceneClass.root, !running && sceneClass.paused, className)}
    >
      {children}
    </svg>
  );
}

type Kit = { shirt: string; legs: string };

function Figure({
  x,
  y,
  scale,
  kit,
  skin,
  motion,
  motionDelay = 0,
  racket = false,
}: {
  x: number;
  y: number;
  scale: number;
  kit: Kit;
  skin: string;
  motion?: string;
  motionDelay?: number;
  racket?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={motion} style={delay(motionDelay)}>
        <ellipse cx="0" cy="0" rx="3.4" ry="1.1" fill="#000" opacity="0.35" />
        <g className={sceneClass.stride} style={delay(motionDelay / 3)}>
          <rect x="-1.7" y="-5.2" width="1.3" height="5.2" rx="0.6" fill={kit.legs} />
          <rect x="0.4" y="-5.2" width="1.3" height="5.2" rx="0.6" fill={kit.legs} />
          <rect x="-2.4" y="-10.6" width="4.8" height="6" rx="1.7" fill={kit.shirt} />
          <circle cx="0" cy="-12.4" r="1.8" fill={skin} />
          {racket ? (
            <g stroke="#e9edf3" strokeWidth="0.5" fill="none">
              <line x1="2.4" y1="-8" x2="4.6" y2="-10.6" />
              <ellipse cx="5.6" cy="-12.2" rx="1.5" ry="2" />
            </g>
          ) : null}
        </g>
      </g>
    </g>
  );
}

const SKIN = ["#f1c9a5", "#e0ac7e", "#c68a5e", "#8d5a3b", "#5e3a26"] as const;
const skin = (index: number) => SKIN[index % SKIN.length]!;

/** Crowd texture for the stands: a tiny repeating tile of heads. */
function Crowd({ id, colors }: { id: string; colors: readonly [string, string, string, string] }) {
  return (
    <pattern id={id} width="8" height="5" patternUnits="userSpaceOnUse">
      <circle cx="1.5" cy="1.5" r="1" fill={colors[0]} />
      <circle cx="5.5" cy="1.2" r="1" fill={colors[1]} />
      <circle cx="3.5" cy="3.8" r="1" fill={colors[2]} />
      <circle cx="7.2" cy="4" r="0.9" fill={colors[3]} />
    </pattern>
  );
}

function Vignette({ id }: { id: string }) {
  return (
    <>
      <defs>
        <radialGradient id={id} cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.62" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id})`} />
    </>
  );
}

// ── Football: a night match seen from the main broadcast camera ─────────────
// Mowing stripes converge towards a vanishing point above the frame.
const FOOTBALL_STRIPES = Array.from({ length: 16 }, (_, index) => {
  const at = (t: number, halfWidth: number) => (160 + halfWidth * t).toFixed(1);
  const a = -1 + index / 8;
  const b = -1 + (index + 1) / 8;
  return `${at(a, 342)},180 ${at(b, 342)},180 ${at(b, 140)},50 ${at(a, 140)},50`;
});

const HOME: Kit = { shirt: "#f4f1ea", legs: "#1d2433" };
const AWAY: Kit = { shirt: "#e4572e", legs: "#f4f1ea" };
const FOOTBALL_PLAYERS = [
  { x: 110, y: 150, kit: HOME, motion: "driftA", wait: -0.4 },
  { x: 142, y: 92, kit: HOME, motion: "driftB", wait: -1.2 },
  { x: 192, y: 122, kit: HOME, motion: "driftC", wait: -2 },
  { x: 232, y: 82, kit: HOME, motion: "driftA", wait: -2.6 },
  { x: 76, y: 102, kit: HOME, motion: "driftB", wait: -0.8 },
  { x: 256, y: 142, kit: HOME, motion: "driftC", wait: -1.6 },
  { x: 128, y: 120, kit: AWAY, motion: "driftC", wait: -0.2 },
  { x: 176, y: 90, kit: AWAY, motion: "driftA", wait: -1.8 },
  { x: 206, y: 152, kit: AWAY, motion: "driftB", wait: -2.2 },
  { x: 150, y: 70, kit: AWAY, motion: "driftC", wait: -1 },
  { x: 94, y: 134, kit: AWAY, motion: "driftA", wait: -3 },
  { x: 242, y: 106, kit: AWAY, motion: "driftB", wait: -0.6 },
] as const;

const FLASHES = [
  [34, 18, 0],
  [78, 30, -1.1],
  [120, 12, -2.3],
  [188, 26, -0.6],
  [236, 14, -1.7],
  [282, 32, -2.9],
] as const;

function FootballScene(props: SceneProps) {
  const id = useIds("sky", "crowd", "light", "vignette");
  return (
    <Canvas {...props}>
      <defs>
        <linearGradient id={id.sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#060a12" />
          <stop offset="1" stopColor="#141d30" />
        </linearGradient>
        <Crowd id={id.crowd} colors={["#3b4660", "#5a6680", "#2c3650", "#4a5470"]} />
        <radialGradient id={id.light} cx="0.5" cy="0" r="0.9">
          <stop offset="0" stopColor="#fff4d6" stopOpacity="0.2" />
          <stop offset="1" stopColor="#fff4d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id.sky})`} />
      <rect y="4" width="320" height="40" fill={`url(#${id.crowd})`} opacity="0.85" />
      {FLASHES.map(([x, y, wait]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="#fff" className={sceneClass.flash} style={delay(wait)} />
      ))}
      <rect y="43" width="320" height="7" fill="#0c1424" />
      {Array.from({ length: 8 }, (_, index) => (
        <rect key={index} x={index * 40 + 2} y="44.5" width="36" height="4" rx="0.6" fill="#18243b" />
      ))}

      <g className={sceneClass.pan}>
        <polygon points="-182,180 502,180 300,50 20,50" fill="#24633a" />
        {FOOTBALL_STRIPES.map((points, index) => (
          <polygon key={points} points={points} fill={index % 2 ? "#2b7340" : "#256a3a"} />
        ))}
        <g fill="none" stroke="#f4f7f2" strokeOpacity="0.78" strokeWidth="1.1">
          <line x1="20" y1="50" x2="300" y2="50" />
          <line x1="20" y1="50" x2="-182" y2="180" />
          <line x1="300" y1="50" x2="502" y2="180" />
          <line x1="160" y1="50" x2="160" y2="180" />
          <ellipse cx="160" cy="106" rx="40" ry="13" />
        </g>
        <circle cx="160" cy="106" r="1.3" fill="#f4f7f2" />
        {FOOTBALL_PLAYERS.map((player, index) => (
          <Figure
            key={`${player.x}-${player.y}`}
            x={player.x}
            y={player.y}
            scale={Number((0.55 + (0.6 * (player.y - 50)) / 130).toFixed(2))}
            kit={player.kit}
            skin={skin(index)}
            motion={sceneClass[player.motion]}
            motionDelay={player.wait}
          />
        ))}
        <g transform="translate(168 108)">
          <g className={sceneClass.ball}>
            <ellipse cx="0.9" cy="1.7" rx="2" ry="0.7" fill="#000" opacity="0.35" />
            <circle r="1.9" fill="#fbfbf7" />
            <circle cx="0.5" cy="-0.4" r="0.6" fill="#2b2f38" />
          </g>
        </g>
      </g>
      <rect width="320" height="120" fill={`url(#${id.light})`} />
      <Vignette id={id.vignette} />
    </Canvas>
  );
}

// ── Basketball: an indoor game, ball on its way to the hoop ─────────────────
const COURT_PLANKS = Array.from({ length: 21 }, (_, index) => {
  const t = -1 + index / 10;
  return { x1: 160 + 200 * t, x2: 160 + 144 * t };
});

const AMBER: Kit = { shirt: "#f2b84b", legs: "#202634" };
const BLUE: Kit = { shirt: "#2f5aa8", legs: "#e9e6dd" };

function BasketballScene(props: SceneProps) {
  const id = useIds("bg", "floor", "crowd", "spot", "vignette");
  return (
    <Canvas {...props}>
      <defs>
        <linearGradient id={id.bg} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0a11" />
          <stop offset="1" stopColor="#21171f" />
        </linearGradient>
        <linearGradient id={id.floor} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b8763b" />
          <stop offset="1" stopColor="#8e5228" />
        </linearGradient>
        <Crowd id={id.crowd} colors={["#4a3b40", "#6b5249", "#3a2f38", "#57463f"]} />
        <radialGradient id={id.spot} cx="0.55" cy="0" r="0.85">
          <stop offset="0" stopColor="#ffe9c7" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ffe9c7" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${id.bg})`} />
      <rect y="12" width="320" height="64" fill={`url(#${id.crowd})`} opacity="0.55" />
      <polygon points="80,0 110,0 150,96 40,96" fill="#fff6e6" opacity="0.04" />
      <polygon points="214,0 244,0 300,96 188,96" fill="#fff6e6" opacity="0.05" />

      <polygon points="-40,180 360,180 304,96 16,96" fill={`url(#${id.floor})`} />
      <g stroke="#6e3b18" strokeOpacity="0.28" strokeWidth="0.5">
        {COURT_PLANKS.map(({ x1, x2 }) => (
          <line key={x1} x1={x1} y1="180" x2={x2} y2="96" />
        ))}
      </g>
      <polygon points="236,108 304,108 318,142 228,142" fill="#8f3e25" opacity="0.55" />
      <g fill="none" stroke="#f6efe4" strokeOpacity="0.62" strokeWidth="0.9">
        <polygon points="236,108 304,108 318,142 228,142" />
        <ellipse cx="232" cy="125" rx="10" ry="15" />
        <path d="M304 92 A 80 36 0 0 0 304 162" />
        <line x1="86" y1="96" x2="62" y2="180" />
        <ellipse cx="74" cy="138" rx="26" ry="13" />
      </g>

      <rect x="310" y="48" width="5" height="64" fill="#2c3240" />
      <rect x="290" y="50" width="24" height="4" fill="#3a4152" />
      <rect x="276" y="30" width="20" height="26" rx="1" fill="#eef2f7" opacity="0.92" />
      <rect x="282" y="43" width="8" height="8" fill="none" stroke="#e4572e" strokeWidth="0.8" />
      <g transform="translate(279 58)">
        <g className={sceneClass.net}>
          <path
            d="M-8 0 L-5 12 M-4 0 L-2.5 12.5 M0 0.2 L0 13 M4 0 L2.5 12.5 M8 0 L5 12 M-6.5 5 L6.5 5 M-5.5 9 L5.5 9"
            stroke="#f4f1ea"
            strokeOpacity="0.85"
            strokeWidth="0.5"
            fill="none"
          />
        </g>
      </g>
      <ellipse cx="279" cy="58" rx="8" ry="2.2" fill="none" stroke="#ff7a1a" strokeWidth="1.6" />

      <Figure x={64} y={140} scale={1.4} kit={AMBER} skin={skin(3)} motion={sceneClass.driftC} motionDelay={-1} />
      <Figure x={238} y={136} scale={1.45} kit={BLUE} skin={skin(1)} motion={sceneClass.driftB} motionDelay={-0.4} />
      <Figure x={110} y={162} scale={1.65} kit={AMBER} skin={skin(0)} motion={sceneClass.driftA} motionDelay={-2} />
      <Figure x={196} y={148} scale={1.6} kit={BLUE} skin={skin(4)} motion={sceneClass.jumpLate} />
      <Figure x={170} y={150} scale={1.6} kit={AMBER} skin={skin(2)} motion={sceneClass.jump} />

      <g transform="translate(173 124)">
        <g className={sceneClass.shotX}>
          <g className={sceneClass.shotY}>
            <g className={sceneClass.spin}>
              <circle r="4.2" fill="#e8772a" />
              <path
                d="M0 -4.2 V4.2 M-4.2 0 H4.2 M-3 -3 Q0 0 -3 3 M3 -3 Q0 0 3 3"
                stroke="#6b3311"
                strokeWidth="0.55"
                fill="none"
              />
            </g>
          </g>
        </g>
      </g>
      <rect width="320" height="180" fill={`url(#${id.spot})`} />
      <Vignette id={id.vignette} />
    </Canvas>
  );
}

// ── Tennis: a rally seen from behind the baseline ───────────────────────────
// Court geometry from a simple perspective model: y = -50 + 220/z, x = 160 + 122·X/z.
const NET_MESH = Array.from({ length: 29 }, (_, index) => 74 + index * 6);

function TennisScene(props: SceneProps) {
  const id = useIds("bg", "crowd", "vignette");
  return (
    <Canvas {...props}>
      <defs>
        <linearGradient id={id.bg} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#081226" />
          <stop offset="1" stopColor="#10213f" />
        </linearGradient>
        <Crowd id={id.crowd} colors={["#2f3d5c", "#4b5a7a", "#26324d", "#3d4b69"]} />
      </defs>
      <rect width="320" height="180" fill={`url(#${id.bg})`} />
      <rect y="2" width="320" height="28" fill={`url(#${id.crowd})`} opacity="0.75" />
      <rect y="29" width="320" height="15" fill="#0c1a33" />
      <polygon points="-84,209 404,209 248,43.6 72,43.6" fill="#1f6b58" />
      <polygon points="38,170 282,170 221,60 99,60" fill="#2d5fae" />
      <g fill="none" stroke="#f4f7fb" strokeOpacity="0.85" strokeWidth="0.9">
        <polygon points="38,170 282,170 221,60 99,60" />
        <line x1="68.5" y1="170" x2="114.3" y2="60" />
        <line x1="251.5" y1="170" x2="205.7" y2="60" />
        <line x1="108.3" y1="74.4" x2="211.7" y2="74.4" />
        <line x1="85.7" y1="128.7" x2="234.3" y2="128.7" />
        <line x1="160" y1="74.4" x2="160" y2="128.7" />
        <line x1="160" y1="60" x2="160" y2="62.5" />
        <line x1="160" y1="170" x2="160" y2="165" />
      </g>

      <Figure
        x={166}
        y={58}
        scale={0.75}
        kit={{ shirt: "#f4d35e", legs: "#1d2433" }}
        skin={skin(2)}
        motion={sceneClass.shuffleFar}
        racket
      />

      <polygon points="72.2,96.7 247.8,96.7 247.8,86.5 72.2,86.5" fill="#0d1424" opacity="0.78" />
      <g stroke="#ffffff" strokeOpacity="0.12" strokeWidth="0.4">
        {NET_MESH.map((x) => (
          <line key={x} x1={x} y1="86.5" x2={x} y2="96.7" />
        ))}
      </g>
      <line x1="72.2" y1="86.5" x2="247.8" y2="86.5" stroke="#f4f7fb" strokeWidth="1.2" />
      <rect x="70.8" y="85" width="2.6" height="12" fill="#c9ced8" />
      <rect x="246.6" y="85" width="2.6" height="12" fill="#c9ced8" />

      <g transform="translate(184 176)">
        <ellipse className={sceneClass.rallyShadow} rx="1.8" ry="0.7" fill="#000" />
      </g>
      <Figure
        x={176}
        y={176}
        scale={1.45}
        kit={{ shirt: "#f4f1ea", legs: "#2b2f3a" }}
        skin={skin(1)}
        motion={sceneClass.shuffle}
        racket
      />
      <g transform="translate(184 158)">
        <circle className={sceneClass.rally} r="1.6" fill="#dcf55a" />
      </g>
      <Vignette id={id.vignette} />
    </Canvas>
  );
}

// ── Cinema: an open road at sunset, letterboxed ─────────────────────────────
const STARS = [
  [30, 24, 0],
  [64, 18, -1.3],
  [102, 30, -2.1],
  [140, 20, -0.7],
  [214, 22, -1.8],
  [250, 32, -2.8],
  [290, 20, -0.3],
] as const;

function CinemaScene(props: SceneProps) {
  const id = useIds("sky", "sun", "vignette");
  return (
    <Canvas {...props}>
      <defs>
        <linearGradient id={id.sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d1533" />
          <stop offset="0.42" stopColor="#5c1f33" />
          <stop offset="0.7" stopColor="#c4492f" />
          <stop offset="0.88" stopColor="#f08a3c" />
          <stop offset="1" stopColor="#f8c46a" />
        </linearGradient>
        <radialGradient id={id.sun} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffe9b0" />
          <stop offset="1" stopColor="#f9a64e" />
        </radialGradient>
      </defs>
      <g className={sceneClass.kenBurns}>
        <rect width="320" height="122" fill={`url(#${id.sky})`} />
        {STARS.map(([x, y, wait]) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r="0.8"
            fill="#fff"
            className={sceneClass.twinkle}
            style={delay(wait)}
          />
        ))}
        <g transform="translate(160 108)">
          <g className={sceneClass.sunset}>
            <circle r="46" fill="#f9b45a" opacity="0.18" />
            <circle r="28" fill={`url(#${id.sun})`} />
          </g>
        </g>
        <g className={sceneClass.parallaxFar}>
          <polygon
            points="-12,120 20,96 48,104 80,84 118,102 150,90 186,104 214,86 250,100 284,82 334,104 334,122 -12,122"
            fill="#6a2434"
          />
        </g>
        <g className={sceneClass.parallaxMid}>
          <polygon
            points="-20,122 14,106 46,114 78,100 112,118 210,118 244,102 280,112 340,98 340,124 -20,124"
            fill="#3b1424"
          />
        </g>
        <rect y="118" width="320" height="62" fill="#170b12" />
        <polygon points="155,118 165,118 262,180 58,180" fill="#22131a" />
        <g stroke="#f8c46a" strokeOpacity="0.28" strokeWidth="0.6">
          <line x1="155" y1="118" x2="58" y2="180" />
          <line x1="165" y1="118" x2="262" y2="180" />
        </g>
        {[0, -0.6, -1.2, -1.8].map((wait) => (
          <rect
            key={wait}
            x="158.8"
            y="119"
            width="2.4"
            height="11"
            rx="0.6"
            fill="#f6d58a"
            className={sceneClass.dash}
            style={delay(wait)}
          />
        ))}
        <g className={sceneClass.parallaxNear}>
          <polygon points="-24,180 -24,128 28,122 70,134 104,180" fill="#0c060b" />
          <polygon points="222,180 254,136 292,124 344,130 344,180" fill="#0c060b" />
        </g>
        <g transform="translate(172 158)">
          <g className={sceneClass.car}>
            <circle cx="-9" cy="1.5" r="3.4" fill="#ff3b30" opacity="0.28" />
            <circle cx="9" cy="1.5" r="3.4" fill="#ff3b30" opacity="0.28" />
            <rect x="-6" y="-8" width="12" height="6" rx="2.5" fill="#0b0609" />
            <rect x="-11" y="-3" width="22" height="7.5" rx="2" fill="#0b0609" />
            <rect x="-10.2" y="0.6" width="3" height="1.4" rx="0.5" fill="#ff3b30" />
            <rect x="7.2" y="0.6" width="3" height="1.4" rx="0.5" fill="#ff3b30" />
          </g>
        </g>
        <g transform="translate(0 46)">
          <g className={sceneClass.birds}>
            {(
              [
                [0, 0],
                [12, -5],
                [22, 3],
              ] as const
            ).map(([x, y]) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <path
                  className={sceneClass.wing}
                  d="M0 0 Q3 -3 6 0 Q9 -3 12 0"
                  stroke="#1b0f17"
                  strokeWidth="1"
                  fill="none"
                  style={delay(-x / 30)}
                />
              </g>
            ))}
          </g>
        </g>
      </g>
      <rect width="320" height="14" fill="#000" />
      <rect y="166" width="320" height="14" fill="#000" />
      <Vignette id={id.vignette} />
    </Canvas>
  );
}

const COMPONENTS: Record<SceneName, (props: SceneProps) => ReactNode> = {
  football: FootballScene,
  basketball: BasketballScene,
  tennis: TennisScene,
  cinema: CinemaScene,
};

export function Scene({ name, ...props }: SceneProps & { name: SceneName }) {
  const Component = COMPONENTS[name];
  return <Component {...props} />;
}

/** Each scene's light, used to tint the frame around it. */
export const SCENE_LIGHT: Record<SceneName, string> = {
  football: "var(--light-pitch)",
  basketball: "var(--light-arena)",
  tennis: "var(--light-court)",
  cinema: "var(--light-cinema)",
};
