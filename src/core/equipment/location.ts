// Orte und Ausstattung nach dem Vorbild von Liftosaur, nur das Modell (Doku 14, E-035, E-099, E-101).
import * as z from 'zod/mini';
import { EQUIPMENT, type Equipment } from '../library/exercise';

/** Zusätzliche Geräte, die keine Übung als Hauptgerät hat: Stapel-Geräte und Bänder (E-101). */
export const EXTRA_GEAR = ['plates', 'loadingPin', 'vest', 'dipBelt', 'backpack', 'band'] as const;
export const GEAR_TYPES = [...EQUIPMENT, ...EXTRA_GEAR, 'custom'] as const;
export type GearType = (typeof GEAR_TYPES)[number];

/** Eingebautes Equipment im Katalog (E-151). Lauffläche und Laufband erfüllen beide „Laufen“. */
export const BUILTIN = [
  'kettlebell',
  'dumbbell',
  'barbell',
  'plates',
  'pullupBar',
  'rings',
  'jumpRope',
  'box',
  'wallBall',
  'medBall',
  'sandbag',
  'climbingRope',
  'ghd',
  'parallettes',
  'rower',
  'airbike',
  'skiErg',
  'bikeErg',
  'runSurface',
  'treadmill',
  'loadingPin',
  'vest',
  'dipBelt',
  'backpack',
  'band',
] as const;
export type Builtin = (typeof BUILTIN)[number];

/** Gewichtsarten (E-101) plus „ohne Gewicht“ für Geräte, die nur vorhanden sind (Rower, Klimmzugstange …). */
export const LOAD_KINDS = ['none', 'fixed', 'plates', 'stack', 'bands'] as const;
export type LoadKind = (typeof LOAD_KINDS)[number];

const kg = z.number().check(z.gte(0), z.lte(500));
export const count = z.number().check(z.int(), z.gte(1), z.lte(99));
const WeightCount = z.object({ kg: z.number().check(z.gt(0), z.lte(500)), count });
export type WeightCount = z.infer<typeof WeightCount>;
const weightList = z.array(WeightCount).check(z.maxLength(60));

/** Scheiben und Stapel nutzen ohne eigene Liste die Scheiben des Ortes (E-101 „einmal je Ort“). */
export const LoadSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('fixed'), items: weightList }),
  z.object({ kind: z.literal('plates'), base: kg, own: z.optional(weightList) }),
  z.object({ kind: z.literal('stack'), base: kg, own: z.optional(weightList) }),
  z.object({ kind: z.literal('bands'), items: weightList }),
]);
export type Load = z.infer<typeof LoadSchema>;

export const ROUNDINGS = ['down', 'nearest'] as const;
export type Rounding = (typeof ROUNDINGS)[number];
export const DIRECTIONS = ['adds', 'assists'] as const;
export type Direction = (typeof DIRECTIONS)[number];

export const GearSchema = z.object({
  id: z.string().check(z.minLength(1)),
  type: z.enum(GEAR_TYPES),
  /** Eingebautes Equipment aus dem Katalog (E-151): Name und Symbol kommen von dort. */
  builtin: z.optional(z.enum(BUILTIN)),
  /** Eigener Name; ohne Namen gilt der eingebaute (i18n). Bei „eigenes Gerät“ Pflicht. */
  name: z.optional(z.string().check(z.minLength(1), z.maxLength(40))),
  /** Anzahl gleicher Geräte, nur bei „ohne Gewicht“ (z. B. 2 Rower). */
  count,
  load: LoadSchema,
  /** Abrunden ist Standard: im MetCon lieber leichter (Doku 14). */
  rounding: z.enum(ROUNDINGS),
  /** Weste, Rucksack, Dip-Gürtel: zu jeder Übung, jedem Modul oder Workout dazunehmbar (E-101). */
  portable: z.boolean(),
  /** Körpergewicht einrechnen: Anteil in % und Richtung (E-099). */
  bodyweight: z.optional(z.object({ share: z.number().check(z.int(), z.gte(5), z.lte(100)), direction: z.enum(DIRECTIONS) })),
});
export type Gear = z.infer<typeof GearSchema>;

export const LocationSchema = z.object({
  id: z.string().check(z.minLength(1)),
  name: z.string().check(z.minLength(1), z.maxLength(40)),
  /** Scheiben des Ortes, Anzahl = Stück insgesamt (nicht je Seite). */
  plates: weightList,
  gear: z.array(GearSchema).check(z.maxLength(80)),
  /** Bedingungen „nur eins gleichzeitig“ als Gruppen von Equipment-Kennungen (E-151); nur in der aufgelösten Ansicht. */
  rules: z.optional(z.array(z.array(z.string()))),
  v: z.literal(1),
});
export type Location = z.infer<typeof LocationSchema>;

export const BodyweightSchema = z.object({
  /** Datum „JJJJ-MM-TT“, ein Wert je Tag. */
  date: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
  kg: z.number().check(z.gte(20), z.lte(400)),
});
export type Bodyweight = z.infer<typeof BodyweightSchema>;

/** Schwere Geräte mit festen Gewichten; alles mit Gewicht nach Art (E-101). */
const DEFAULT_KIND: Partial<Record<GearType, LoadKind>> = {
  kettlebell: 'fixed',
  dumbbell: 'fixed',
  wallBall: 'fixed',
  medBall: 'fixed',
  sandbag: 'fixed',
  barbell: 'plates',
  plates: 'fixed',
  loadingPin: 'stack',
  vest: 'stack',
  dipBelt: 'stack',
  backpack: 'stack',
  band: 'bands',
};

/** Leergewichte als Vorschlag (Doku 14: Leergewicht zählt), änderbar. */
const DEFAULT_BASE: Partial<Record<GearType, number>> = { barbell: 20, loadingPin: 2, vest: 5, dipBelt: 1, backpack: 1 };
const PORTABLE: ReadonlySet<GearType> = new Set(['vest', 'dipBelt', 'backpack']);

/** Liegt das Gewicht am Körper, rechnet die App das Körpergewicht standardmäßig ein (Pull-up mit Weste). */
const WITH_BODYWEIGHT: ReadonlySet<GearType> = new Set(['vest', 'dipBelt', 'backpack', 'pullupBar', 'rings', 'parallettes']);

export function loadFor(kind: LoadKind, type: GearType): Load {
  switch (kind) {
    case 'none':
      return { kind };
    case 'fixed':
    case 'bands':
      return { kind, items: [] };
    case 'plates':
    case 'stack':
      // Eine Weste hat eigene Einsätze, die nur in sie passen; alles andere nimmt die Scheiben des Ortes.
      return { kind, base: DEFAULT_BASE[type] ?? 0, ...(type === 'vest' ? { own: [] } : {}) };
  }
}

export function newGear(id: string, type: GearType, name?: string): Gear {
  return {
    id,
    type,
    ...(name ? { name } : {}),
    count: 1,
    load: loadFor(DEFAULT_KIND[type] ?? 'none', type),
    rounding: 'down',
    portable: PORTABLE.has(type),
    ...(WITH_BODYWEIGHT.has(type) ? { bodyweight: { share: 100, direction: 'adds' as const } } : {}),
  };
}

/** Das Gerät, das eine Übung am Ort nutzt: das erste der passenden Art (Doku 14 „Übung ↔ Gerät“). */
export function gearFor(loc: Location, equipment: Equipment): Gear | undefined {
  return loc.gear.find((g) => g.type === equipment);
}

export const hasWeights = (g: Gear): boolean => g.load.kind !== 'none';

/** Hat der Ort Equipment dieser Art? Übungen ohne Equipment gehen überall (Ort-Chip, E-151). */
export const hasGear = (loc: Location, need: Equipment | undefined): boolean => !need || loc.gear.some((g) => g.type === need);

/**
 * Machbar an einem Ort (E-151): Jede Art hat am Ort ein Equipment, und keine Bedingung „nur eins gleichzeitig“ wird
 * verletzt. Verletzt ist sie, wenn zwei oder mehr gebrauchte Arten am Ort nur von Equipment dieser Bedingung erfüllt
 * werden. Gilt fürs ganze Workout, auch über Module hinweg; Gewichte und Anzahl zählen (noch) nicht.
 */
export function feasibleAt(needs: Iterable<Equipment>, loc: Location): boolean {
  const providers: string[][] = [];
  for (const need of new Set(needs)) {
    const ids = loc.gear.filter((g) => g.type === need).map((g) => g.id);
    if (!ids.length) return false;
    providers.push(ids);
  }
  return (loc.rules ?? []).every((rule) => providers.filter((ids) => ids.every((id) => rule.includes(id))).length < 2);
}

/** Neuester Eintrag zählt (Doku 14). */
export function latestBodyweight(list: readonly Bodyweight[]): Bodyweight | undefined {
  let best: Bodyweight | undefined;
  for (const b of list) if (!best || b.date > best.date) best = b;
  return best;
}
