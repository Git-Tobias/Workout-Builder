// Orte und Ausstattung nach dem Vorbild von Liftosaur, nur das Modell (Doku 14, E-035, E-099, E-101).
import * as z from 'zod/mini';
import { EQUIPMENT, type Kind, KindSchema, ownKind } from '../library/exercise';
import { EXTRA_TYPES } from '../timer/model';

/** Zusätzliche Geräte, die keine Übung als Hauptgerät hat: Stapel-Geräte und Bänder (E-101). */
export const EXTRA_GEAR = ['plates', 'loadingPin', 'vest', 'dipBelt', 'backpack', 'band'] as const;
export const GEAR_TYPES = [...EQUIPMENT, ...EXTRA_GEAR, 'custom'] as const;
export type GearType = (typeof GEAR_TYPES)[number];

/** Standard-Equipment, fest in der App (E-154); Hantelscheiben sind Scheiben-Sätze des Ortes. Lauffläche und Laufband erfüllen beide „Laufen“. */
export const BUILTIN = [
  'kettlebell',
  'dumbbell',
  'barbell',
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
  'dipBar',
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

/** Symbole: je Standard-Equipment eins, dazu Hantelscheiben und ein allgemeines für eigenes Equipment. */
export const ICONS = [...BUILTIN, 'plates', 'generic'] as const;
export type Icon = (typeof ICONS)[number];

/** Gewichtsarten (E-101) plus „ohne Gewicht“ für Geräte, die nur vorhanden sind (Rower, Klimmzugstange …). */
export const LOAD_KINDS = ['none', 'fixed', 'plates', 'stack', 'bands'] as const;
export type LoadKind = (typeof LOAD_KINDS)[number];

const kg = z.number().check(z.gte(0), z.lte(500));
export const count = z.number().check(z.int(), z.gte(1), z.lte(99));
const WeightCount = z.object({ kg: z.number().check(z.gt(0), z.lte(500)), count });
export type WeightCount = z.infer<typeof WeightCount>;
const weightList = z.array(WeightCount).check(z.maxLength(60));

/** Etablierte Bandfarben (E-155, Vorbild Liftosaur); Name des Bandes ist ohne eigenen Namen die Farbe. */
export const BAND_COLORS = ['yellow', 'orange', 'red', 'black', 'purple', 'green', 'blue', 'gray'] as const;
export type BandColor = (typeof BAND_COLORS)[number];
const Band = z.object({
  /** „zählt als“ in kg. */
  kg: z.number().check(z.gt(0), z.lte(500)),
  count,
  color: z.optional(z.enum(BAND_COLORS)),
  name: z.optional(z.string().check(z.minLength(1), z.maxLength(40))),
});
export type Band = z.infer<typeof Band>;

/** Scheiben und Stapel nutzen ohne eigene Liste einen Scheiben-Satz des Ortes (E-101, E-154). */
export const LoadSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('none') }),
  z.object({ kind: z.literal('fixed'), items: weightList }),
  /** Quelle: eigene Scheiben, sonst der Scheiben-Satz `set` des Ortes, sonst sein Standard-Satz (E-154). */
  z.object({ kind: z.literal('plates'), base: kg, own: z.optional(weightList), set: z.optional(z.string()) }),
  z.object({ kind: z.literal('stack'), base: kg, own: z.optional(weightList), set: z.optional(z.string()) }),
  /** Bänder; `combine: false` = immer nur ein Band (fehlt = kombinierbar). */
  z.object({ kind: z.literal('bands'), items: z.array(Band).check(z.maxLength(60)), combine: z.optional(z.boolean()) }),
]);
export type Load = z.infer<typeof LoadSchema>;

/** Abrunden: schwerstes Gewicht ≤ Ziel; Aufrunden: leichtestes ≥ Ziel (E-155). */
export const ROUNDINGS = ['down', 'up'] as const;
export type Rounding = (typeof ROUNDINGS)[number];

export const GearSchema = z.object({
  id: z.string().check(z.minLength(1)),
  type: z.enum(GEAR_TYPES),
  /** Weitere Arten, die es erfüllt (E-152), z. B. Rig → Klimmzugstange und Ringe. */
  also: z.optional(z.array(KindSchema).check(z.maxLength(60))),
  /** Dient zusätzlich als dieser Zusatz (E-161), z. B. Sandbag als Backpack; bleibt Equipment seiner Arten. */
  asExtra: z.optional(z.array(z.enum(EXTRA_TYPES)).check(z.maxLength(EXTRA_TYPES.length))),
  /** Standard-Equipment (E-154): ohne eigenen Namen heißt es wie eingebaut (i18n). */
  builtin: z.optional(z.enum(BUILTIN)),
  icon: z.enum(ICONS),
  /** Eigener Name; ohne Namen gilt der eingebaute (i18n). Bei eigenem Equipment Pflicht. */
  name: z.optional(z.string().check(z.minLength(1), z.maxLength(40))),
  /** Anzahl gleicher Geräte, nur bei „ohne Gewicht“ (z. B. 2 Rower). */
  count,
  load: LoadSchema,
  /** Abrunden ist Standard: im MetCon lieber leichter (Doku 14). */
  rounding: z.enum(ROUNDINGS),
  // „tragbar“ und „Körpergewicht einrechnen“ gibt es nicht mehr (E-156): Zusatz wählt der Eintrag im Editor.
  // Ältere Daten mit diesen Feldern lesen sich weiter, die Felder fallen beim Lesen weg.
});
export type Gear = z.infer<typeof GearSchema>;

/** Scheiben-Satz eines Ortes, z. B. „50 mm“ (E-154); Anzahl = Stück insgesamt (nicht je Seite). */
export const PlateSetSchema = z.object({
  id: z.string().check(z.minLength(1)),
  name: z.string().check(z.minLength(1), z.maxLength(40)),
  items: weightList,
});
export type PlateSet = z.infer<typeof PlateSetSchema>;

/** Ein Ort mit seinem Equipment; alle Einstellungen gelten nur hier (E-154, Vorbild Liftosaur). */
export const LocationSchema = z.object({
  id: z.string().check(z.minLength(1)),
  name: z.string().check(z.minLength(1), z.maxLength(40)),
  sets: z.array(PlateSetSchema).check(z.maxLength(10)),
  /** Bis 80 alte Geräte plus Spielraum (B-042). */
  gear: z.array(GearSchema).check(z.maxLength(100)),
  /** Bedingungen „nur eins gleichzeitig“ als Gruppen von Equipment-Kennungen (E-151), je mindestens 2. */
  rules: z.array(z.array(z.string().check(z.minLength(1))).check(z.minLength(2), z.maxLength(20))).check(z.maxLength(20)),
  v: z.literal(3),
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

export function newGear(id: string, type: GearType, name?: string, icon: Icon = 'generic'): Gear {
  return {
    id,
    type,
    icon,
    ...(name ? { name } : {}),
    count: 1,
    load: loadFor(DEFAULT_KIND[type] ?? 'none', type),
    rounding: 'down',
  };
}

/** Ist es genau dieses Gerät: Standard-Art oder eigenes Equipment unter seinem Namen (E-165)? */
const isExactly = (g: Pick<Gear, 'type' | 'builtin' | 'name'>, need: Kind): boolean =>
  g.type === need || (!g.builtin && !!g.name && ownKind(g.name) === need);

/** Erfüllt das Equipment diese Art, als eigene, weitere oder unter seinem Namen (E-152, E-165)? */
export const fits = (g: Pick<Gear, 'type' | 'also' | 'builtin' | 'name'>, need: Kind): boolean =>
  isExactly(g, need) || !!g.also?.includes(need);

/** Wahl im Steckbrief „Je Ort“ (E-154): Kennung eines Equipments des Ortes oder „keins“. */
export const NO_GEAR = 'none';

/** Was eine Übung braucht: ihre Art und ihre Wahl je Ort (Ort-Kennung → Equipment-Kennung bzw. „none“). */
export interface Need {
  readonly equipment?: Kind | undefined;
  /** Weiteres Equipment ohne Gewicht (E-165). */
  readonly second?: Kind | undefined;
  readonly gearAt?: Readonly<Record<string, string>> | undefined;
}

/** Equipment, das die Automatik nimmt: zuerst eines, das genau dieses Gerät ist, sonst das erste passende (E-152). */
export function autoGear(loc: Location, equipment: Kind): Gear | undefined {
  return loc.gear.find((g) => isExactly(g, equipment)) ?? loc.gear.find((g) => fits(g, equipment));
}

/** Das Gerät und das weitere Equipment je als eigener Bedarf; das weitere ohne Wahl je Ort (E-165). */
const partsOf = (ex: Need): Need[] => [ex, ...(ex.second ? [{ equipment: ex.second }] : [])];

/** Eigene Wahl im Steckbrief, solange sie als Art der Übung nutzbar ist (E-157); eine unpassende gilt nicht. */
function chosenGear(loc: Location, ex: Need): Gear | undefined {
  const choice = ex.gearAt?.[loc.id];
  const need = ex.equipment;
  return choice ? loc.gear.find((g) => g.id === choice && (!need || fits(g, need))) : undefined;
}

/** Das Equipment, das eine Übung am Ort nutzt: eigene Wahl im Steckbrief vor der Automatik; „keins“ = ohne (E-154). */
export function gearFor(loc: Location, ex: Need): Gear | undefined {
  if (ex.gearAt?.[loc.id] === NO_GEAR) return undefined;
  return chosenGear(loc, ex) ?? (ex.equipment ? autoGear(loc, ex.equipment) : undefined);
}

/** Equipment, das diese Übung am Ort nutzen kann; undefined = braucht keins (ohne Art oder „keins“ gewählt). */
function providers(loc: Location, ex: Need): string[] | undefined {
  const choice = ex.gearAt?.[loc.id];
  if (choice === NO_GEAR || !ex.equipment) return undefined;
  const chosen = chosenGear(loc, ex);
  if (chosen) return [chosen.id];
  const need = ex.equipment;
  return loc.gear.filter((g) => fits(g, need)).map((g) => g.id);
}

/** Ist die Übung am Ort machbar? Übungen ohne Equipment gehen überall (Ort-Chip, E-151); weiteres zählt mit (E-165). */
export const hasGear = (loc: Location, ex: Need): boolean => partsOf(ex).every((n) => providers(loc, n)?.length !== 0);

/** Geräte der Übung, die am Ort fehlen („Am Ort fehlt“, E-154, E-165). */
export const missingKinds = (loc: Location, ex: Need): Kind[] =>
  partsOf(ex).flatMap((n) => (n.equipment && providers(loc, n)?.length === 0 ? [n.equipment] : []));

/**
 * Machbar an einem Ort (E-151..E-154): Jede Übung hat am Ort ein Equipment, und keine Bedingung „nur eins gleichzeitig“
 * wird verletzt. Gebunden an eine Bedingung sind die Übungen, die am Ort nur Equipment dieser Bedingung nutzen können;
 * verletzt ist sie, wenn kein einzelnes ihrer Equipments alle gebundenen erfüllt. Gilt fürs ganze Workout, auch über
 * Module hinweg; Gewichte und Anzahl zählen (noch) nicht.
 */
export function feasibleAt(needs: Iterable<Need>, loc: Location): boolean {
  const all: string[][] = [];
  for (const n of [...needs].flatMap(partsOf)) {
    const ids = providers(loc, n);
    if (!ids) continue;
    if (!ids.length) return false;
    all.push(ids);
  }
  return loc.rules.every((rule) => {
    const bound = all.filter((ids) => ids.every((id) => rule.includes(id)));
    return rule.some((id) => bound.every((ids) => ids.includes(id)));
  });
}

/** Standard-Satz eines Ortes: „50 mm“, sonst der erste (E-154). */
export const defaultSet = (loc: Location): PlateSet | undefined => loc.sets.find((x) => x.name === STANDARD_SET) ?? loc.sets[0];
export const STANDARD_SET = '50 mm';

/** Der Scheiben-Satz, den Scheiben/Stapel ohne eigene Scheiben nutzen; fehlt der gewählte, gilt der Standard-Satz. */
export function setFor(loc: Location, g: Gear): PlateSet | undefined {
  if (g.load.kind !== 'plates' && g.load.kind !== 'stack') return undefined;
  const id = g.load.set;
  return (id ? loc.sets.find((x) => x.id === id) : undefined) ?? defaultSet(loc);
}

/** Neuester Eintrag zählt (Doku 14). */
export function latestBodyweight(list: readonly Bodyweight[]): Bodyweight | undefined {
  let best: Bodyweight | undefined;
  for (const b of list) if (!best || b.date > best.date) best = b;
  return best;
}
