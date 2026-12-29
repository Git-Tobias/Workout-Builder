import type { Icon } from '../../core/equipment/location';
import type { Pattern, PatternFamily } from '../../core/library/exercise';

// Alle Symbole der App (E-191), Regeln in Doku 18 „Symbole“: Raster 24, Strich 2, runde Enden, Vorder- oder Seitenansicht.
// Gefüllt sind nur Play, Pause, Punkte und Köpfe. Die Zeichen .callout und .error in theme.css folgen denselben Regeln.
const ring = (x: number, y: number, r: number) => `M${x + r} ${y}a${r} ${r} 0 1 1-${2 * r} 0a${r} ${r} 0 1 1 ${2 * r} 0`;
/** Volle Scheibe aus dem Strich: ein kleiner Ring und seine Mitte. */
const disc = (x: number, y: number, r: number) => `${ring(x, y, r)}M${x} ${y}h.01`;
const head = (x: number, y: number) => disc(x, y, 1.25);
const dot = (x: number, y: number) => disc(x, y, 0.6);

/** Bedienung und Navigation. */
const CONTROLS = {
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M4.5 12.5l5 5 10-11',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  up: 'M5 15l7-7 7 7',
  down: 'M5 9l7 7 7-7',
  arrowUp: 'M12 20V4M6 10l6-6 6 6',
  arrowDown: 'M12 4v16M6 14l6 6 6-6',
  undo: 'M8.5 4 4 8.5 8.5 13M4 8.5h10.5a5.75 5.75 0 0 1 0 11.5H8',
  redo: 'M15.5 4 20 8.5 15.5 13M20 8.5H9.5a5.75 5.75 0 0 0 0 11.5H16',
  search: `${ring(10.5, 10.5, 6.5)}M15.5 15.5 21 21`,
  filter: `M3 8h7M16 8h5${ring(13, 8, 3)}M3 16h3M12 16h9${ring(9, 16, 3)}`,
  play: 'M8 5v14l11-7z',
  pause: 'M7 5.5h2v13H7zM15 5.5h2v13h-2z',
  more: `${dot(5, 12)}${dot(12, 12)}${dot(19, 12)}`,
  text: 'M4 6h16M4 12h16M4 18h9',
  names: `M2 18 6.5 6.5 11 18M3.5 14.5h6${ring(16.75, 14.75, 3.25)}M20 11.5V18`,
  home: 'M4.5 3.5h15A1.5 1.5 0 0 1 21 5v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 15V5a1.5 1.5 0 0 1 1.5-1.5zM7 8h10M7 12h6M8 16.5l-2 5M16 16.5l2 5',
  library: 'M3.5 4h4.5v16H3.5zM8 4h4.5v16H8M15.5 5.5l3-.8 3.6 14.4-3 .8z',
  calendar: 'M5.5 5h13A2 2 0 0 1 20.5 7v11.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM3.5 10.5h17M8 2.5V6M16 2.5V6',
  profile: `${ring(12, 14.5, 6.5)}M8 9.3 7.2 5.1A2.15 2.15 0 0 1 9.3 2.5h5.4a2.15 2.15 0 0 1 2.1 2.6L16 9.3M9.5 13v.5M14.5 13v.5M9.5 17q2.5 1.7 5 0`,
  stopwatch: `${ring(12, 13.5, 7.5)}M12 9.5v4l2.5 2M9.5 2.5h5`,
  swap: 'M4 7.5h16M16.5 4 20 7.5 16.5 11M20 16.5H4M7.5 13 4 16.5 7.5 20',
  star: 'M11.25 3.8Q12 2.3 12.75 3.8l2.4 4.8 5.3.8Q22.1 9.6 20.9 10.8l-3.9 3.7.9 5.3Q18.2 21.5 16.7 20.7L12 18.2l-4.7 2.5Q5.8 21.5 6.1 19.8l.9-5.3-3.9-3.7Q1.9 9.6 3.55 9.4l5.3-.8z',
  /** Body Focus: Figur im Sucher (E-316). */
  focus: `M3 7.5V5a2 2 0 0 1 2-2h2.5M16.5 3H19a2 2 0 0 1 2 2v2.5M21 16.5V19a2 2 0 0 1-2 2h-2.5M7.5 21H5a2 2 0 0 1-2-2v-2.5${head(12, 6.75)}M7.75 11h8.5M12 11v3.25M9.75 18 12 14.25 14.25 18`,
  tag: `M4 5.5A1.5 1.5 0 0 1 5.5 4h6.6a2 2 0 0 1 1.4.6l6.4 6.4a2 2 0 0 1 0 2.8l-6.1 6.1a2 2 0 0 1-2.8 0L4.6 13.5a2 2 0 0 1-.6-1.4z${dot(8.5, 8.5)}`,
  bookmark: 'M7.5 3.5h9A1.5 1.5 0 0 1 18 5v15.5L12 16l-6 4.5V5a1.5 1.5 0 0 1 1.5-1.5z',
  help: `${ring(12, 12, 9)}M9.4 9.6a2.6 2.6 0 1 1 3.9 2.2c-.8.5-1.3 1-1.3 1.9M12 16.75h.01`,
  sides: 'M12 4v16M7.5 7.5 3 12l4.5 4.5M16.5 7.5 21 12l-4.5 4.5',
};

/** Equipment (E-151), dazu Körpergewicht und „Keins“, die für eigenes Equipment nicht wählbar sind (E-170, E-173). */
const GEAR: Record<Icon | 'body' | 'none', string> = {
  none: `${ring(12, 12, 9)}M5.7 5.7l12.6 12.6`,
  body: `${head(12, 4)}M5.5 9l6.5 1.5L18.5 9M12 10.5V15M8.5 21.5 12 15l3.5 6.5`,
  kettlebell: 'M9.5 21h5a6.5 6.5 0 1 0-5 0zM8 9.3 7.2 5.6A2.15 2.15 0 0 1 9.3 3h5.4a2.15 2.15 0 0 1 2.1 2.6L16 9.3',
  dumbbell:
    'M9 12h6M5 7h3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM16 7h3a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM1.5 11v2M22.5 11v2',
  barbell: 'M1.5 12h21M7 5.5v13M17 5.5v13M3.75 9v6M20.25 9v6',
  plates: `${ring(12, 12, 9)}${ring(12, 12, 1.25)}M9.25 7.24a5.5 5.5 0 0 1 5.5 0M17.5 12a5.5 5.5 0 0 1-2.75 4.76M9.25 16.76A5.5 5.5 0 0 1 6.5 12`,
  sandbag: 'M6.5 6.5h11a4 4 0 0 1 4 4v4a4 4 0 0 1-4 4h-11a4 4 0 0 1-4-4v-4a4 4 0 0 1 4-4zM6.5 6.5v12M17.5 6.5v12M10 12.5h4',
  wallBall: `${ring(12, 12, 9)}M4 8c5 3 11 3 16 0M4 16c5-3 11-3 16 0`,
  medBall: `${ring(12, 12, 9)}M12 3v18M6 5.3c3.5 4 3.5 9.4 0 13.4M18 5.3c-3.5 4-3.5 9.4 0 13.4`,
  slamBall: `${ring(12, 10, 7)}M7 21h10M3.5 17.5 2 16M20.5 17.5 22 16`,
  bench: `M2.5 13h14.5M5 13v7M3 20h4M18.5 20V10${ring(18.5, 6.5, 3.25)}M16 20h5`,
  box: 'M12 3l8.5 4.5v9L12 21l-8.5-4.5v-9zM3.5 7.5 12 12l8.5-4.5M12 12v9M6.5 13.5l2.5 1.3',
  rack: 'M7.5 3v18M16.5 3v18M5 21h5M14 21h5M3 9h18M3 5.5v7M21 5.5v7',
  pullupBar: 'M2 8.5 5.5 4h13L22 8.5M8 4v17M16 4v17M5.5 21H10.5M13.5 21h5',
  rings: `M6.5 2.5V12M17.5 2.5V12${ring(6.5, 16, 4)}${ring(17.5, 16, 4)}`,
  dipBar: 'M2 9.5 10.5 5M13.5 13 22 8.5M4 8.5V19M8.5 6v9.5M15.5 12v9.5M20 9.5V18',
  parallettes: 'M2 11.5 10.5 7M13.5 16 22 11.5M4 10.5v5M8.5 8v5M15.5 15v5M20 12.5v5',
  ghd: `M2.5 21h19M7.5 21v-6M2.5 15h16M3 15a4.5 4.5 0 0 1 9 0M18.5 21V3${head(15, 5.5)}${head(15, 10.5)}`,
  climbingRope: 'M5 3h14M9.5 3c0 3 5 3 5 6s-5 3-5 6 5 3 5 6M14.5 3c0 3-5 3-5 6s5 3 5 6-5 3-5 6',
  jumpRope: 'M4 3h2a1 1 0 0 1 1 1v5H3V4a1 1 0 0 1 1-1zM18 3h2a1 1 0 0 1 1 1v5h-4V4a1 1 0 0 1 1-1zM5 9v5a7 7 0 0 0 14 0V9',
  rower: `${ring(6.5, 11, 4.5)}M6.5 15.5v5M4 20.5h5M10.5 13.5l11 3.5M20 16.5v4M13.5 10.5h5M16 10.5V15M6.5 11h.01`,
  airbike: `${ring(7.5, 15, 5.5)}M7.5 9.5v11M2 15h11M8.3 9.5 10.5 3.5H7M13 15h4.5M14.5 8.5h6M17.5 8.5V21M14.5 21h6.5`,
  bikeErg: `${ring(6.5, 16, 4)}M6.5 16 10 5.5H6.5M8.7 9.5l7.3 6.5V21M16 16l1.5-8M15 7.5h5M12.5 21h7`,
  skiErg: `M7 2.5l5 7.5 5-7.5M12 10v3.5${ring(12, 16.5, 3)}M5 21.5h14M7.75 9.5v3M16.25 9.5v3`,
  sled: 'M2.5 20.5H16c3.5 0 5.5-2 5.5-5.5M6.5 20.5 4.5 4M10.5 16.5h7M10.5 12.5h7M14 12.5V7.5',
  runSurface: 'M8 3 3.5 21M16 3l4.5 18M12 4v2M12 11v2M12 18v2',
  treadmill: 'M4 17h14.5a2 2 0 0 1 0 4H4a2 2 0 0 1 0-4zM18.5 17 16 4h-4.5M17.2 11H12',
  loadingPin: `${ring(12, 4.5, 2)}M12 6.5V10M5 10h14v4H5zM5 14v4h14v-4M12 18v3M8.5 21h7`,
  vest: 'M8.5 3c0 2.5 1.3 4 3.5 4s3.5-1.5 3.5-4L19 4.5V9c-1.3 1-1.3 2.5 0 3.5V21H5v-8.5C6.3 11.5 6.3 10 5 9V4.5zM9.5 12.5h5M9.5 16.5h5',
  dipBelt: `M21.5 6c0 2-4.3 3.5-9.5 3.5S2.5 8 2.5 6 6.8 2.5 12 2.5 21.5 4 21.5 6zM6.5 9l5.5 5.5L17.5 9${ring(12, 18, 3.5)}`,
  backpack:
    'M5.5 12.5a6.5 6.5 0 0 1 13 0V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2zM9.5 6V4a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 4v2M9 21v-4.5h6V21M9.5 12h5',
  band: 'M15.2 3.5a3.7 3.7 0 0 1 5.3 5.3L8.8 20.5a3.7 3.7 0 0 1-5.3-5.3z',
  generic: 'M3.5 4.5v7.3a2 2 0 0 0 .6 1.4l7 7a2 2 0 0 0 2.8 0l6.3-6.3a2 2 0 0 0 0-2.8l-7-7a2 2 0 0 0-1.4-.6H4.5a1 1 0 0 0-1 1zM8 8h.01',
};

/** Bewegungsmuster: eine Figur in der Haltung, die das Muster ausmacht (E-191). */
const FIGURES: Record<Pattern | PatternFamily, string> = {
  squat: `${head(13.5, 4)}M18.5 10.5 12 8.5 8 14.5h7.5L13 21h3`,
  lunge: `${head(11, 3.5)}M11 8v5.5l6.5 1V21h2.5M11 13.5 8.5 19.5 3 21`,
  hinge: `${head(19.5, 5.5)}M15.5 8 5.5 9.5l3 5L7 21h3M15.5 8v7.5${ring(15.5, 18.25, 2.75)}`,
  pushH: `${head(20.5, 8)}M17.5 11.5 2.5 18M17.5 11.5V20M2.5 18v2`,
  pushV: `${head(12, 7.5)}M2.5 4h19M3 1.8v4.4M21 1.8v4.4M6.5 4v4.5l5.5 3.5 5.5-3.5V4M12 12v3.5M8.5 22l3.5-6.5 3.5 6.5`,
  pullH: `${head(20, 10.5)}M16.5 13 2.5 19.5M16.5 13V4M12 4h9`,
  pullV: `M3 3h18M5.75 3 9.5 10.5h5L18.25 3${head(12, 5.75)}M12 10.5v5M10 21.5l2-6 2 6`,
  core: `${head(4, 6.5)}M5.5 10.5 10.5 19 21 9.5M5.5 10.5l8.5.5`,
  carry: `${head(12, 3.5)}M5.5 13V9.5L12 8l6.5 1.5V13M12 8v6.5M9 21.5l3-7 3 7${disc(5.5, 15, 1)}${disc(18.5, 15, 1)}`,
  gait: `${head(15.5, 3.5)}M7 12l1.5-3.5h5l3 3.5H20M13.5 8.5 11 14l4 2.5-1 5M11 14l-2 4H4`,
  jump: `${head(12, 3.5)}M5.5 4.5 12 9l6.5-4.5M12 9v4M9.5 18 8 14.5l4-1.5 4 1.5L14.5 18M5 21.5h14`,
  push: `M20.5 3v18.5${head(11.5, 4.5)}M20.5 9.5H11L7.5 15 3 21.5M7.5 15l4.5 2v4.5`,
  pull: `M20.5 3v18.5${head(5.5, 4.75)}M20.5 9.5H7.5L9.5 15.5l5.5 6M9.5 15.5 9 21.5`,
};

export const GLYPHS = { ...CONTROLS, ...GEAR, ...FIGURES };
export type IconName = keyof typeof GLYPHS;

/** Flächen statt Linien: Tasten des Timers, aus der Ferne zu treffen. */
export const SOLID: ReadonlySet<IconName> = new Set<IconName>(['play', 'pause']);
