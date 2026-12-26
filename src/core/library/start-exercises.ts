// Startbibliothek (Doku 12 „Startumfang“): Übungen, die in MetCons wirklich vorkommen, mit den Pflichtfeldern.
// Claude befüllt, Tobi prüft (E-048). Namen englisch wie in Liftosaur (E-023). Neue Einträge kommen beim nächsten Start dazu,
// eigene Änderungen an bestehenden bleiben erhalten (siehe adapters/db.ts).
import type { ExtraType, SideFlow, TempoKind } from '../timer/model';
import { type BodyFocus, type Equipment, type Exercise, measureOfKind, type Pattern } from './exercise';

interface Spec {
  readonly name: string;
  /** Nur Muster, die für sich eine volle Übung wären (E-204): Thruster = Front Squat und Push Press. Fehlt bei Ergometern (E-027). */
  readonly patterns?: readonly Pattern[];
  /** Tempi, das erste ist der Standard (E-160); Standard: Wdh/10 s. Leer = nur nach Zeit. */
  readonly tempi?: readonly TempoKind[];
  /** Body Focus, wenn der Vorschlag aus den Mustern nicht passt (E-169), Hauptfokus zuerst (E-193). */
  readonly focus?: readonly BodyFocus[];
  readonly eq?: Equipment;
  readonly count?: number;
  /** Weiteres Equipment ohne Gewicht (E-165), auch beim Körpergewicht (E-245). */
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
    patterns: [...(s.patterns ?? [])],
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
  { name: 'Air Squat', patterns: ['squat'], tempo: 6.5, extras: VEST },
  { name: 'Goblet Squat', patterns: ['squat'], eq: 'kettlebell', tempo: 4.5 },
  { name: 'Double KB Front Squat', patterns: ['squat'], eq: 'kettlebell', count: 2, tempo: 4 },
  { name: 'Front Squat', patterns: ['squat'], eq: 'barbell', tempo: 4.5 },
  { name: 'Back Squat', patterns: ['squat'], eq: 'barbell', second: 'rack', tempo: 4 },
  { name: 'Overhead Squat', patterns: ['squat'], focus: ['lower', 'core'], eq: 'barbell', tempo: 4 },
  { name: 'Thruster', patterns: ['squat', 'pushV'], eq: 'barbell', tempo: 4.5 },
  { name: 'KB Thruster', patterns: ['squat', 'pushV'], eq: 'kettlebell', count: 2, tempo: 4 },
  { name: 'Wall Ball', patterns: ['squat', 'pushV'], eq: 'wallBall', tempo: 4.5, aliases: ['Wall Ball Shot'] },
  { name: 'Wall Sit', patterns: ['squat'], tempi: SECONDS, extras: VEST },
  // Lunge
  { name: 'Walking Lunge', patterns: ['lunge'], sides: 'alternating', tempo: 6, extras: HOLD },
  { name: 'Reverse Lunge', patterns: ['lunge'], sides: 'alternating', tempo: 5, extras: HOLD },
  { name: 'KB Front Rack Lunge', patterns: ['lunge'], eq: 'kettlebell', sides: 'alternating', tempo: 4.5 },
  { name: 'DB Walking Lunge', patterns: ['lunge'], eq: 'dumbbell', count: 2, sides: 'alternating', tempo: 5 },
  { name: 'DB Step-up', patterns: ['lunge'], eq: 'dumbbell', count: 2, second: 'box', sides: 'alternating', tempo: 4 },
  { name: 'Bulgarian Split Squat', patterns: ['lunge'], eq: 'bench', sides: 'sequential', tempo: 4, extras: HOLD },
  { name: 'Step-up', patterns: ['lunge'], eq: 'box', sides: 'alternating', tempo: 4.5, aliases: ['Box Step-up'], extras: HOLD },
  { name: 'Pistol', patterns: ['lunge'], sides: 'alternating', tempo: 3.5, aliases: ['Pistol Squat'], extras: VEST },
  { name: 'Jumping Lunge', patterns: ['lunge', 'jump'], sides: 'alternating', tempo: 7, extras: VEST },
  // Hinge
  {
    name: 'KB Swing',
    patterns: ['hinge'],
    focus: ['lower', 'core'],
    eq: 'kettlebell',
    tempo: 6,
    aliases: ['Kettlebell Swing', 'Russian KB Swing'],
    cue: 'Hüfte explosiv strecken, Rücken neutral',
  },
  { name: 'American KB Swing', patterns: ['hinge'], focus: ['lower', 'core'], eq: 'kettlebell', tempo: 5 },
  { name: 'Single Arm KB Swing', patterns: ['hinge'], focus: ['lower', 'core'], eq: 'kettlebell', sides: 'perRound', tempo: 6 },
  { name: 'Double KB Swing', patterns: ['hinge'], focus: ['lower', 'core'], eq: 'kettlebell', count: 2, tempo: 5.5 },
  { name: 'KB Deadlift', patterns: ['hinge'], eq: 'kettlebell', tempo: 5 },
  { name: 'Deadlift', patterns: ['hinge'], eq: 'barbell', tempo: 4.5 },
  { name: 'Romanian Deadlift', patterns: ['hinge'], eq: 'barbell', tempo: 4, aliases: ['RDL'] },
  { name: 'Single Leg RDL', patterns: ['hinge'], focus: ['lower', 'core'], eq: 'kettlebell', sides: 'sequential', tempo: 3.5 },
  { name: 'KB Clean', patterns: ['hinge'], focus: ['full'], eq: 'kettlebell', sides: 'sequential', tempo: 4.5 },
  { name: 'Power Clean', patterns: ['hinge'], focus: ['full'], eq: 'barbell', tempo: 3.5 },
  { name: 'Squat Clean', patterns: ['squat', 'hinge'], focus: ['full'], eq: 'barbell', tempo: 3 },
  { name: 'Hang Power Clean', patterns: ['hinge'], focus: ['full'], eq: 'barbell', tempo: 4 },
  { name: 'Power Snatch', patterns: ['hinge'], focus: ['full'], eq: 'barbell', tempo: 3.5 },
  { name: 'DB Snatch', patterns: ['hinge'], focus: ['full'], eq: 'dumbbell', sides: 'alternating', tempo: 4 },
  { name: 'KB Snatch', patterns: ['hinge'], focus: ['full'], eq: 'kettlebell', sides: 'sequential', tempo: 4.5 },
  { name: 'Sumo Deadlift High Pull', patterns: ['hinge', 'pullV'], eq: 'barbell', tempo: 4.5, aliases: ['SDHP'] },
  { name: 'KB High Pull', patterns: ['hinge', 'pullV'], eq: 'kettlebell', tempo: 5 },
  { name: 'GHD Hip Extension', patterns: ['hinge'], eq: 'ghd', tempo: 4, extras: HOLD },
  { name: 'Good Morning', patterns: ['hinge'], eq: 'barbell', tempo: 4 },
  { name: 'Sandbag Over Shoulder', patterns: ['hinge'], focus: ['full'], eq: 'sandbag', tempo: 2 },
  // Push horizontal
  { name: 'Push-up', patterns: ['pushH'], focus: ['upper', 'core'], tempo: 6, extras: VEST, pct: 65 },
  { name: 'Hand Release Push-up', patterns: ['pushH'], focus: ['upper', 'core'], tempo: 4.5, extras: VEST, pct: 65 },
  { name: 'Burpee', patterns: ['pushH', 'jump'], tempo: 3, extras: VEST },
  { name: 'Bar Facing Burpee', patterns: ['pushH', 'jump'], second: 'barbell', tempo: 2.5, extras: VEST },
  { name: 'Burpee Box Jump Over', patterns: ['pushH', 'jump'], eq: 'box', tempo: 2, extras: VEST },
  { name: 'Bench Press', patterns: ['pushH'], eq: 'barbell', second: 'bench', tempo: 4 },
  { name: 'DB Bench Press', patterns: ['pushH'], eq: 'dumbbell', count: 2, second: 'bench', tempo: 4 },
  // Push vertikal
  { name: 'Strict Press', patterns: ['pushV'], eq: 'barbell', tempo: 4, aliases: ['Shoulder Press'] },
  { name: 'Push Press', patterns: ['pushV'], focus: ['upper', 'lower'], eq: 'barbell', tempo: 4.5 },
  { name: 'Push Jerk', patterns: ['pushV'], focus: ['full'], eq: 'barbell', tempo: 4 },
  { name: 'KB Clean & Press', patterns: ['hinge', 'pushV'], eq: 'kettlebell', count: 2, tempo: 3 },
  { name: 'Single Arm KB Clean & Press', patterns: ['hinge', 'pushV'], eq: 'kettlebell', sides: 'perRound', tempo: 3 },
  { name: 'KB Push Press', patterns: ['pushV'], focus: ['upper', 'lower'], eq: 'kettlebell', count: 2, tempo: 4.5 },
  { name: 'DB Push Press', patterns: ['pushV'], focus: ['upper', 'lower'], eq: 'dumbbell', count: 2, tempo: 4.5 },
  { name: 'Handstand Push-up', patterns: ['pushV'], tempo: 3.5, aliases: ['HSPU'], extras: VEST },
  { name: 'Pike Push-up', patterns: ['pushV'], tempo: 4, extras: VEST },
  { name: 'Ring Dip', patterns: ['pushV'], eq: 'rings', tempo: 4, extras: HANG },
  { name: 'Dip', patterns: ['pushV'], eq: 'dipBar', tempo: 4.5, aliases: ['Bar Dip'], extras: HANG },
  // Pull horizontal
  { name: 'Ring Row', patterns: ['pullH'], eq: 'rings', tempo: 5, extras: VEST },
  { name: 'Bent Over Row', patterns: ['pullH'], eq: 'barbell', tempo: 4.5 },
  { name: 'Single Arm KB Row', patterns: ['pullH'], eq: 'kettlebell', sides: 'sequential', tempo: 5 },
  { name: 'KB Gorilla Row', patterns: ['pullH'], focus: ['upper', 'core'], eq: 'kettlebell', count: 2, sides: 'alternating', tempo: 4.5 },
  { name: 'Renegade Row', patterns: ['pullH'], focus: ['upper', 'core'], eq: 'dumbbell', count: 2, sides: 'alternating', tempo: 3.5 },
  { name: 'DB Row', patterns: ['pullH'], eq: 'dumbbell', sides: 'sequential', tempo: 5 },
  // Pull vertikal
  { name: 'Pull-up', patterns: ['pullV'], eq: 'pullupBar', tempo: 4.5, extras: HANG },
  { name: 'Chin-up', patterns: ['pullV'], eq: 'pullupBar', tempo: 4, extras: HANG },
  { name: 'Chest to Bar Pull-up', patterns: ['pullV'], eq: 'pullupBar', tempo: 4, aliases: ['C2B'], extras: HANG },
  { name: 'Bar Muscle-up', patterns: ['pushV', 'pullV'], eq: 'pullupBar', tempo: 2.5, extras: HANG },
  { name: 'Ring Muscle-up', patterns: ['pushV', 'pullV'], eq: 'rings', tempo: 2, extras: HANG },
  { name: 'Rope Climb', patterns: ['pullV'], eq: 'climbingRope', tempo: 0.5, extras: VEST },
  // Core
  { name: 'Sit-up', patterns: ['core'], tempo: 5, aliases: ['AbMat Sit-up'], extras: HOLD },
  { name: 'GHD Sit-up', patterns: ['core'], eq: 'ghd', tempo: 4, extras: HOLD },
  { name: 'Toes-to-Bar', patterns: ['core'], focus: ['core', 'upper'], eq: 'pullupBar', tempo: 4, aliases: ['T2B'], extras: VEST },
  { name: 'Knees to Elbows', patterns: ['core'], focus: ['core', 'upper'], eq: 'pullupBar', tempo: 4, aliases: ['K2E'], extras: VEST },
  { name: 'V-up', patterns: ['core'], tempo: 4.5, extras: VEST },
  { name: 'Hollow Hold', patterns: ['core'], tempi: SECONDS, extras: VEST },
  { name: 'Hollow Rock', patterns: ['core'], tempo: 6, extras: VEST },
  { name: 'Plank', patterns: ['core'], tempi: SECONDS, extras: VEST },
  { name: 'Side Plank', patterns: ['core'], tempi: SECONDS, sides: 'sequential', extras: VEST },
  { name: 'L-Sit', patterns: ['core'], tempi: SECONDS, eq: 'parallettes', extras: VEST },
  { name: 'Russian Twist', patterns: ['core'], eq: 'medBall', tempo: 8 },
  { name: 'Med Ball Slam', patterns: ['core'], focus: ['full'], eq: 'slamBall', tempo: 4.5, aliases: ['Slam Ball'] },
  // Carry
  { name: 'Farmer Carry', patterns: ['carry'], tempi: DIST, eq: 'kettlebell', count: 2, tempo: 12 },
  { name: 'Suitcase Carry', patterns: ['carry'], tempi: DIST, eq: 'kettlebell', sides: 'sequential', tempo: 12 },
  { name: 'Front Rack Carry', patterns: ['carry'], tempi: DIST, eq: 'kettlebell', count: 2, tempo: 12 },
  { name: 'Overhead Carry', patterns: ['carry'], tempi: DIST, eq: 'kettlebell', sides: 'sequential', tempo: 10 },
  { name: 'Sandbag Bear Hug Carry', patterns: ['carry'], tempi: DIST, eq: 'sandbag', tempo: 10 },
  // Gait
  { name: 'Run', patterns: ['gait'], tempi: PACE, eq: 'run', tempo: 35, extras: RUN },
  { name: 'Shuttle Run', patterns: ['gait'], tempi: PACE, eq: 'run', tempo: 30, extras: RUN },
  { name: 'Bear Crawl', patterns: ['gait'], focus: ['full'], tempi: DIST, tempo: 8, extras: VEST },
  // Sled (E-166): Strecke, Gewicht auf dem Schlitten.
  { name: 'Sled Push', patterns: ['gait'], focus: ['full'], tempi: DIST, eq: 'sled', tempo: 8, aliases: ['Prowler Push'] },
  { name: 'Sled Pull', patterns: ['gait'], focus: ['full'], tempi: DIST, eq: 'sled', tempo: 8, aliases: ['Sled Drag'] },
  { name: 'Handstand Walk', patterns: ['gait'], focus: ['upper'], tempi: DIST, tempo: 5, extras: VEST },
  // Jump
  { name: 'Double Under', patterns: ['jump'], eq: 'jumpRope', tempo: 17, aliases: ['DU'], extras: VEST },
  { name: 'Single Under', patterns: ['jump'], eq: 'jumpRope', tempo: 25, extras: VEST },
  { name: 'Box Jump', patterns: ['jump'], eq: 'box', tempo: 3.5, extras: VEST },
  { name: 'Box Jump Over', patterns: ['jump'], eq: 'box', tempo: 3.5, extras: VEST },
  { name: 'Broad Jump', patterns: ['jump'], tempo: 3, extras: VEST },
  { name: 'Tuck Jump', patterns: ['jump'], tempo: 5, extras: VEST },
  // Ergometer ohne Muster (E-027)
  { name: 'Row', focus: ['full'], tempi: ERG500, eq: 'rower', tempo: 2.5, m: 40, aliases: ['Rudern'] },
  { name: 'Airbike', focus: ['full'], tempi: ERG1000, eq: 'airbike', tempo: 3, m: 55, aliases: ['Assault Bike', 'Echo Bike'] },
  { name: 'SkiErg', focus: ['full'], tempi: ERG500, eq: 'skiErg', tempo: 2, m: 35.7 },
  { name: 'BikeErg', focus: ['lower'], tempi: ERG1000, eq: 'bikeErg', tempo: 2.5, m: 80 },
];

export const START_EXERCISES: readonly Exercise[] = SPECS.map(make);
