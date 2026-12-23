// Startbibliothek (Doku 12 „Startumfang“, Doku 17 M2.1): Übungen, die in MetCons wirklich vorkommen, mit den Pflichtfeldern.
// Claude befüllt, Tobi prüft (E-048). Namen englisch wie in Liftosaur (E-023). Neue Einträge kommen beim nächsten Start dazu,
// eigene Änderungen an bestehenden bleiben erhalten (siehe adapters/db.ts).
import type { ExtraType, SideFlow, TempoKind } from '../timer/model';
import { type BodyFocus, type Equipment, type Exercise, measureOfKind, type Pattern } from './exercise';

interface Spec {
  readonly name: string;
  readonly primary?: Pattern;
  /** Nebenmuster mit Faktor, z. B. { core: 0.5 }. */
  readonly sec?: Partial<Record<Pattern, number>>;
  /** Tempi, das erste ist der Standard (E-160); Standard: Wdh/10 s. Leer = nur nach Zeit. */
  readonly tempi?: readonly TempoKind[];
  /** Body Focus, wenn der Vorschlag aus den Mustern nicht passt (E-169), Hauptfokus zuerst (E-193). */
  readonly focus?: readonly BodyFocus[];
  readonly eq?: Equipment;
  readonly count?: number;
  /** Weiteres Equipment ohne Gewicht (E-165). */
  readonly second?: Equipment;
  readonly sides?: SideFlow;
  /** Grundtempo in der Standard-Messart je 10 s; Sekunden haben keins. */
  readonly tempo?: number;
  /** Tempo in Metern je 10 s bei Ergometern, die auch Cal zählen (E-159). */
  readonly m?: number;
  readonly aliases?: readonly string[];
  readonly cue?: string;
  /** Passender Zusatz bei Körpergewicht (E-157), Vorschlag für den Steckbrief. */
  readonly extras?: readonly ExtraType[];
  /** Körperanteil in %, nur wenn nicht 100 (E-157). */
  readonly pct?: number;
}

const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function make(s: Spec): Exercise {
  const tempi = [...(s.tempi ?? ['reps'])];
  const first = tempi[0] && measureOfKind(tempi[0]);
  return {
    id: slug(s.name),
    name: s.name,
    ...(s.aliases ? { aliases: [...s.aliases] } : {}),
    ...(s.primary ? { primary: s.primary } : {}),
    secondary: Object.entries(s.sec ?? {}).map(([pattern, factor]) => ({ pattern: pattern as Pattern, factor: factor as number })),
    tempi,
    ...(s.focus ? { focus: [...s.focus] } : {}),
    ...(s.eq ? { equipment: s.eq } : {}),
    equipmentCount: s.count ?? 1,
    ...(s.second ? { second: s.second } : {}),
    unilateral: s.sides !== undefined,
    ...(s.sides ? { sides: s.sides } : {}),
    tempo: { ...(s.tempo && first ? { [first]: s.tempo } : {}), ...(s.m ? { meters: s.m } : {}) },
    ...(s.cue ? { cue: s.cue } : {}),
    ...(s.extras ? { extras: [...s.extras] } : {}),
    ...(s.pct ? { bodyPct: s.pct } : {}),
    source: 'standard',
    v: 1,
  };
}

const SECONDS: readonly TempoKind[] = [];
// Vorschläge für „Zusatz“ (E-157): Ziehen und Dips mit Gürtel, Weste oder Band; Laufen mit Weste oder Rucksack; sonst Weste.
// Jede Körpergewichtsübung hat mindestens einen (E-174).
const HANG: readonly ExtraType[] = ['dipBelt', 'vest', 'band'];
const VEST: readonly ExtraType[] = ['vest'];
const RUN: readonly ExtraType[] = ['vest', 'backpack', 'carry'];
/** Weste oder Gewicht in der Hand: Ausfallschritte, Step-ups, Sit-ups, GHD (E-163, E-174). */
const HOLD: readonly ExtraType[] = ['vest', 'carry'];
const DIST: readonly TempoKind[] = ['meters'];
const PACE: readonly TempoKind[] = ['pace'];
const ERG500: readonly TempoKind[] = ['calories', 'split500'];
const ERG1000: readonly TempoKind[] = ['calories', 'split1000'];

const SPECS: readonly Spec[] = [
  // Squat
  { name: 'Air Squat', primary: 'squat', tempo: 5, extras: VEST },
  { name: 'Goblet Squat', primary: 'squat', eq: 'kettlebell', tempo: 3.5 },
  { name: 'Double KB Front Squat', primary: 'squat', eq: 'kettlebell', count: 2, tempo: 3 },
  { name: 'Front Squat', primary: 'squat', eq: 'barbell', tempo: 3 },
  { name: 'Back Squat', primary: 'squat', eq: 'barbell', second: 'rack', tempo: 3 },
  { name: 'Overhead Squat', primary: 'squat', sec: { core: 0.5 }, eq: 'barbell', tempo: 2.5 },
  { name: 'Thruster', primary: 'squat', sec: { pushV: 1 }, eq: 'barbell', tempo: 3 },
  { name: 'KB Thruster', primary: 'squat', sec: { pushV: 1 }, eq: 'kettlebell', count: 2, tempo: 3 },
  { name: 'Wall Ball', primary: 'squat', sec: { pushV: 0.5 }, eq: 'wallBall', tempo: 3, aliases: ['Wall Ball Shot'] },
  { name: 'Wall Sit', primary: 'squat', tempi: SECONDS, extras: VEST },
  // Lunge
  { name: 'Walking Lunge', primary: 'lunge', sides: 'alternating', tempo: 4, extras: HOLD },
  { name: 'Reverse Lunge', primary: 'lunge', sides: 'alternating', tempo: 4, extras: HOLD },
  { name: 'KB Front Rack Lunge', primary: 'lunge', eq: 'kettlebell', sides: 'alternating', tempo: 3 },
  { name: 'DB Walking Lunge', primary: 'lunge', eq: 'dumbbell', count: 2, sides: 'alternating', tempo: 3.5 },
  { name: 'DB Step-up', primary: 'lunge', eq: 'dumbbell', count: 2, second: 'box', sides: 'alternating', tempo: 3 },
  { name: 'Bulgarian Split Squat', primary: 'lunge', eq: 'bench', sides: 'sequential', tempo: 3, extras: HOLD },
  { name: 'Step-up', primary: 'lunge', eq: 'box', sides: 'alternating', tempo: 3.5, aliases: ['Box Step-up'], extras: HOLD },
  { name: 'Pistol', primary: 'lunge', sides: 'alternating', tempo: 2, aliases: ['Pistol Squat'], extras: VEST },
  { name: 'Jumping Lunge', primary: 'jump', sec: { lunge: 0.5 }, sides: 'alternating', tempo: 4, extras: VEST },
  // Hinge
  {
    name: 'KB Swing',
    primary: 'hinge',
    sec: { core: 0.5 },
    eq: 'kettlebell',
    tempo: 4,
    aliases: ['Kettlebell Swing', 'Russian KB Swing'],
    cue: 'Hüfte explosiv strecken, Rücken neutral',
  },
  { name: 'American KB Swing', primary: 'hinge', sec: { core: 0.5 }, eq: 'kettlebell', tempo: 3.5 },
  { name: 'Single Arm KB Swing', primary: 'hinge', sec: { core: 0.5 }, eq: 'kettlebell', sides: 'perRound', tempo: 4 },
  { name: 'Double KB Swing', primary: 'hinge', sec: { core: 0.5 }, eq: 'kettlebell', count: 2, tempo: 3.5 },
  { name: 'KB Deadlift', primary: 'hinge', eq: 'kettlebell', tempo: 4 },
  { name: 'Deadlift', primary: 'hinge', eq: 'barbell', tempo: 3 },
  { name: 'Romanian Deadlift', primary: 'hinge', eq: 'barbell', tempo: 3, aliases: ['RDL'] },
  { name: 'Single Leg RDL', primary: 'hinge', sec: { core: 0.5 }, eq: 'kettlebell', sides: 'sequential', tempo: 2.5 },
  { name: 'KB Clean', focus: ['full'], primary: 'hinge', eq: 'kettlebell', sides: 'sequential', tempo: 3 },
  { name: 'Power Clean', focus: ['full'], primary: 'hinge', sec: { squat: 0.5 }, eq: 'barbell', tempo: 2 },
  { name: 'Squat Clean', focus: ['full'], primary: 'squat', sec: { hinge: 1 }, eq: 'barbell', tempo: 2 },
  { name: 'Hang Power Clean', focus: ['full'], primary: 'hinge', sec: { squat: 0.5 }, eq: 'barbell', tempo: 2.5 },
  { name: 'Power Snatch', primary: 'hinge', sec: { pushV: 0.5 }, eq: 'barbell', tempo: 2 },
  { name: 'DB Snatch', primary: 'hinge', sec: { pushV: 0.5 }, eq: 'dumbbell', sides: 'alternating', tempo: 3 },
  { name: 'KB Snatch', primary: 'hinge', sec: { pushV: 0.5 }, eq: 'kettlebell', sides: 'sequential', tempo: 3 },
  { name: 'Sumo Deadlift High Pull', primary: 'pullV', sec: { hinge: 0.5 }, eq: 'barbell', tempo: 3, aliases: ['SDHP'] },
  { name: 'KB High Pull', primary: 'pullV', sec: { hinge: 0.5 }, eq: 'kettlebell', tempo: 3.5 },
  { name: 'GHD Hip Extension', primary: 'hinge', eq: 'ghd', tempo: 3, extras: HOLD },
  { name: 'Good Morning', primary: 'hinge', eq: 'barbell', tempo: 3 },
  { name: 'Sandbag Over Shoulder', focus: ['full'], primary: 'hinge', sec: { squat: 0.5 }, eq: 'sandbag', tempo: 1.5 },
  // Push horizontal
  { name: 'Push-up', primary: 'pushH', sec: { core: 0.5 }, tempo: 4, extras: VEST, pct: 65 },
  { name: 'Hand Release Push-up', primary: 'pushH', sec: { core: 0.5 }, tempo: 3, extras: VEST, pct: 65 },
  { name: 'Burpee', primary: 'pushH', sec: { jump: 1, squat: 0.5 }, tempo: 2, extras: VEST },
  { name: 'Bar Facing Burpee', primary: 'pushH', sec: { jump: 1, squat: 0.5 }, tempo: 1.5, extras: VEST },
  { name: 'Burpee Box Jump Over', primary: 'jump', sec: { pushH: 1, squat: 0.5 }, eq: 'box', tempo: 1.2, extras: VEST },
  { name: 'Bench Press', primary: 'pushH', eq: 'barbell', second: 'bench', tempo: 3 },
  { name: 'DB Bench Press', primary: 'pushH', eq: 'dumbbell', count: 2, second: 'bench', tempo: 3 },
  // Push vertikal
  { name: 'Strict Press', primary: 'pushV', eq: 'barbell', tempo: 3, aliases: ['Shoulder Press'] },
  { name: 'Push Press', focus: ['upper', 'lower'], primary: 'pushV', sec: { squat: 0.5 }, eq: 'barbell', tempo: 3 },
  { name: 'Push Jerk', primary: 'pushV', sec: { squat: 0.5 }, eq: 'barbell', tempo: 2.5 },
  { name: 'KB Clean & Press', primary: 'pushV', sec: { hinge: 0.5 }, eq: 'kettlebell', count: 2, tempo: 2 },
  { name: 'Single Arm KB Clean & Press', primary: 'pushV', sec: { hinge: 0.5 }, eq: 'kettlebell', sides: 'perRound', tempo: 2 },
  { name: 'KB Push Press', focus: ['upper', 'lower'], primary: 'pushV', sec: { squat: 0.5 }, eq: 'kettlebell', count: 2, tempo: 3 },
  { name: 'DB Push Press', focus: ['upper', 'lower'], primary: 'pushV', sec: { squat: 0.5 }, eq: 'dumbbell', count: 2, tempo: 3 },
  { name: 'Handstand Push-up', primary: 'pushV', tempo: 2, aliases: ['HSPU'], extras: VEST },
  { name: 'Pike Push-up', primary: 'pushV', tempo: 3, extras: VEST },
  { name: 'Ring Dip', primary: 'pushV', eq: 'rings', tempo: 2.5, extras: HANG },
  { name: 'Dip', primary: 'pushV', eq: 'dipBar', tempo: 2.5, aliases: ['Bar Dip'], extras: HANG },
  // Pull horizontal
  { name: 'Ring Row', primary: 'pullH', eq: 'rings', tempo: 3.5, extras: VEST },
  { name: 'Bent Over Row', focus: ['upper'], primary: 'pullH', sec: { hinge: 0.5 }, eq: 'barbell', tempo: 3 },
  { name: 'Single Arm KB Row', primary: 'pullH', eq: 'kettlebell', sides: 'sequential', tempo: 3.5 },
  { name: 'KB Gorilla Row', primary: 'pullH', sec: { core: 0.5 }, eq: 'kettlebell', count: 2, sides: 'alternating', tempo: 3 },
  { name: 'Renegade Row', primary: 'pullH', sec: { core: 0.5, pushH: 0.5 }, eq: 'dumbbell', count: 2, sides: 'alternating', tempo: 2 },
  { name: 'DB Row', primary: 'pullH', eq: 'dumbbell', sides: 'sequential', tempo: 3.5 },
  // Pull vertikal
  { name: 'Pull-up', primary: 'pullV', eq: 'pullupBar', tempo: 3, extras: HANG },
  { name: 'Chin-up', primary: 'pullV', eq: 'pullupBar', tempo: 3, extras: HANG },
  { name: 'Chest to Bar Pull-up', primary: 'pullV', eq: 'pullupBar', tempo: 3, aliases: ['C2B'], extras: HANG },
  { name: 'Bar Muscle-up', primary: 'pullV', sec: { pushV: 0.5 }, eq: 'pullupBar', tempo: 1.5, extras: HANG },
  { name: 'Ring Muscle-up', primary: 'pullV', sec: { pushV: 0.5 }, eq: 'rings', tempo: 1, extras: HANG },
  { name: 'Rope Climb', primary: 'pullV', eq: 'climbingRope', tempo: 0.5, extras: VEST },
  // Core
  { name: 'Sit-up', primary: 'core', tempo: 4, aliases: ['AbMat Sit-up'], extras: HOLD },
  { name: 'GHD Sit-up', primary: 'core', eq: 'ghd', tempo: 3, extras: HOLD },
  { name: 'Toes-to-Bar', primary: 'core', sec: { pullV: 0.5 }, eq: 'pullupBar', tempo: 3, aliases: ['T2B'], extras: VEST },
  { name: 'Knees to Elbows', primary: 'core', sec: { pullV: 0.5 }, eq: 'pullupBar', tempo: 3, aliases: ['K2E'], extras: VEST },
  { name: 'V-up', primary: 'core', tempo: 3, extras: VEST },
  { name: 'Hollow Hold', primary: 'core', tempi: SECONDS, extras: VEST },
  { name: 'Hollow Rock', primary: 'core', tempo: 5, extras: VEST },
  { name: 'Plank', primary: 'core', tempi: SECONDS, extras: VEST },
  { name: 'Side Plank', primary: 'core', tempi: SECONDS, sides: 'sequential', extras: VEST },
  { name: 'L-Sit', primary: 'core', tempi: SECONDS, eq: 'parallettes', extras: VEST },
  { name: 'Russian Twist', primary: 'core', eq: 'medBall', tempo: 5 },
  { name: 'Med Ball Slam', focus: ['full'], primary: 'core', sec: { hinge: 0.5 }, eq: 'slamBall', tempo: 3, aliases: ['Slam Ball'] },
  // Carry
  { name: 'Farmer Carry', primary: 'carry', sec: { core: 0.5 }, tempi: DIST, eq: 'kettlebell', count: 2, tempo: 12 },
  { name: 'Suitcase Carry', primary: 'carry', sec: { core: 0.5 }, tempi: DIST, eq: 'kettlebell', sides: 'sequential', tempo: 12 },
  { name: 'Front Rack Carry', primary: 'carry', sec: { core: 0.5 }, tempi: DIST, eq: 'kettlebell', count: 2, tempo: 12 },
  { name: 'Overhead Carry', primary: 'carry', sec: { core: 0.5 }, tempi: DIST, eq: 'kettlebell', sides: 'sequential', tempo: 10 },
  { name: 'Sandbag Bear Hug Carry', primary: 'carry', sec: { core: 0.5 }, tempi: DIST, eq: 'sandbag', tempo: 10 },
  // Gait
  { name: 'Run', primary: 'gait', tempi: PACE, eq: 'run', tempo: 35, extras: RUN },
  { name: 'Shuttle Run', primary: 'gait', tempi: PACE, eq: 'run', tempo: 30, extras: RUN },
  { name: 'Bear Crawl', focus: ['full'], primary: 'gait', sec: { core: 0.5 }, tempi: DIST, tempo: 8, extras: VEST },
  // Sled (E-166): Strecke, Gewicht auf dem Schlitten.
  { name: 'Sled Push', primary: 'gait', sec: { pushH: 0.5 }, tempi: DIST, eq: 'sled', tempo: 8, aliases: ['Prowler Push'] },
  { name: 'Sled Pull', primary: 'gait', sec: { pullH: 0.5 }, tempi: DIST, eq: 'sled', tempo: 8, aliases: ['Sled Drag'] },
  { name: 'Handstand Walk', focus: ['upper'], primary: 'gait', sec: { pushV: 0.5 }, tempi: DIST, tempo: 5, extras: VEST },
  // Jump
  { name: 'Double Under', primary: 'jump', eq: 'jumpRope', tempo: 20, aliases: ['DU'], extras: VEST },
  { name: 'Single Under', primary: 'jump', eq: 'jumpRope', tempo: 25, extras: VEST },
  { name: 'Box Jump', primary: 'jump', eq: 'box', tempo: 2.5, extras: VEST },
  { name: 'Box Jump Over', primary: 'jump', eq: 'box', tempo: 2, extras: VEST },
  { name: 'Broad Jump', primary: 'jump', tempo: 2, extras: VEST },
  { name: 'Tuck Jump', primary: 'jump', tempo: 3, extras: VEST },
  // Ergometer ohne Muster (E-027)
  { name: 'Row', focus: ['full'], tempi: ERG500, eq: 'rower', tempo: 3, m: 35, aliases: ['Rudern'] },
  { name: 'Airbike', focus: ['full'], tempi: ERG1000, eq: 'airbike', tempo: 3, m: 55, aliases: ['Assault Bike', 'Echo Bike'] },
  { name: 'SkiErg', focus: ['full'], tempi: ERG500, eq: 'skiErg', tempo: 3, m: 30 },
  { name: 'BikeErg', focus: ['lower'], tempi: ERG1000, eq: 'bikeErg', tempo: 3.5, m: 75 },
];

export const START_EXERCISES: readonly Exercise[] = SPECS.map(make);
