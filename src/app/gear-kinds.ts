// Die Wahl „Gewichte“ (E-166): Keine · Einzeln · Scheiben je Seite · Scheiben an einer Stelle · Bänder, Erklärung nur,
// wo der Name nicht reicht. Equipment in festen Gruppen, damit man es schnell findet (E-164, E-166): dieselben Gruppen
// bei der Auswahl am Ort, bei „Nutzbar als“ und beim Equipment einer Übung.
import { type Builtin, LOAD_KINDS, type LoadKind } from '../core/equipment/location';
import { EQUIPMENT, type Equipment, isOwnKind, type Kind, ownName } from '../core/library/exercise';
import { EQUIPMENT_LABEL, LOAD_KIND_HINT, LOAD_KIND_LABEL } from '../i18n/de';

export const KINDS = LOAD_KINDS.map((k) => {
  const sub = LOAD_KIND_HINT[k];
  return { id: k, name: LOAD_KIND_LABEL[k], ...(sub ? { sub } : {}) };
});
export const isKind = (v: string): v is LoadKind => (LOAD_KINDS as readonly string[]).includes(v);

/** Equipment, das Übungen brauchen (für „Nutzbar als“ und die Übung). */
export const EQUIPMENT_GROUPS = [
  { id: 'weights', items: ['kettlebell', 'dumbbell', 'barbell', 'sandbag', 'wallBall', 'medBall', 'slamBall'] },
  { id: 'support', items: ['bench', 'box', 'rack'] },
  { id: 'body', items: ['pullupBar', 'rings', 'dipBar', 'parallettes', 'ghd', 'climbingRope', 'jumpRope'] },
  { id: 'cardio', items: ['rower', 'airbike', 'skiErg', 'bikeErg', 'sled', 'run'] },
] as const satisfies readonly { id: string; items: readonly Equipment[] }[];

/** Standard-Equipment bei der Auswahl am Ort: Laufen als Outdoor Run und Treadmill, dazu der Zusatz. */
export const BUILTIN_GROUPS = [
  ...EQUIPMENT_GROUPS.map((g) => ({
    id: g.id,
    items: g.items.flatMap((e): Builtin[] => (e === 'run' ? ['runSurface', 'treadmill'] : [e])),
  })),
  { id: 'extra' as const, items: ['vest', 'dipBelt', 'backpack', 'loadingPin', 'band'] satisfies Builtin[] },
];

/** Heißt eigenes Equipment wie Standard-Equipment („sled“ → Sled), ist es nutzbar als dieses (E-166). */
export const standardFor = (name: string): Equipment | undefined =>
  EQUIPMENT.find((e) => EQUIPMENT_LABEL[e].toLowerCase() === name.trim().toLowerCase());

/** Eigene Namen, die wie Standard-Equipment heißen, stehen nicht doppelt in Listen: dort gilt der Standard-Chip. */
export const withoutStandardNames = <K extends Kind>(list: readonly K[]): K[] =>
  list.filter((k) => !isOwnKind(k) || !standardFor(ownName(k)));
