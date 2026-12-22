// Standard-Equipment und Änderungen an einem Ort (E-154, Vorbild Liftosaur): Jeder Ort hat sein eigenes Equipment mit
// allen Einstellungen; das Standard-Equipment ist nur die Vorlage, aus der man auswählt.
import {
  EQUIPMENT,
  type Equipment,
  type Exercise,
  isOwnKind,
  type Kind,
  kindKey,
  type OwnKind,
  ownKind,
  sameKind,
} from '../library/exercise';
import { EXTRA_TYPES, type ExtraType } from '../timer/model';
import {
  type Builtin,
  fits,
  type Gear,
  type GearType,
  type Icon,
  kindIcon,
  type LoadKind,
  type Location,
  loadFor,
  newGear,
  type PlateSet,
  STANDARD_SET,
} from './location';

/** Lauffläche und Laufband sind eigene Standard-Equipments, erfüllen aber beide „Laufen“ (E-151). */
const FITS: Partial<Record<Builtin, GearType>> = { runSurface: 'run', treadmill: 'run' };

export const builtinId = (b: Builtin): string => `eq-${b}`;

/** Standard-Equipment mit den Vorgaben aus Doku 14 (Gewichtsart, Leergewicht, tragbar, Körpergewicht), ohne Gewichte. */
export function builtinGear(b: Builtin): Gear {
  return { ...newGear(builtinId(b), FITS[b] ?? (b as GearType), undefined, b), builtin: b };
}

/** Eigenes Equipment eines Ortes; ohne Gewichtsart nur vorhanden. */
export function ownGear(
  gearId: string,
  gearName: string,
  icon: Icon,
  fitsTo: readonly Kind[],
  kind: LoadKind,
  asExtra: readonly ExtraType[] = [],
): Gear {
  const g = newGear(gearId, 'custom', gearName, icon);
  const base = withFits({ ...g, load: loadFor(kind, 'custom') }, fitsTo);
  const set = EXTRA_TYPES.filter((t) => asExtra.includes(t));
  return set.length ? { ...base, asExtra: set } : base;
}

/** „Als Zusatz“ (E-161) an- oder abwählen, in der Reihenfolge von EXTRA_TYPES; leer fällt weg. */
export function withExtra<T extends Pick<Gear, 'asExtra'>>(g: T, t: ExtraType): T {
  const now = g.asExtra ?? [];
  const next = EXTRA_TYPES.filter((x) => (x === t ? !now.includes(t) : now.includes(x)));
  const { asExtra: _, ...rest } = g;
  return (next.length ? { ...rest, asExtra: next } : rest) as T;
}

const isEquipment = (t: GearType): t is Equipment => (EQUIPMENT as readonly GearType[]).includes(t);

/** Eigene Art, wenn sie eine Übungsart ist (Weste, Loading Pin … haben keine). */
export const ownFit = (g: Pick<Gear, 'type'>): Equipment | undefined => (isEquipment(g.type) ? g.type : undefined);

/** Alle Arten, die das Equipment erfüllt („passt zu“, E-152), eigene zuerst; der eigene Name zählt still mit (E-165). */
export const fitsOf = (g: Pick<Gear, 'type' | 'also'>): Kind[] => {
  const own = ownFit(g);
  return [...(own ? [own] : []), ...(g.also ?? [])];
};

/** „Passt zu“ gibt es nur bei eigenem Equipment und Standard-Equipment mit Übungsart (nicht bei Zusatz-Equipment). */
export const canFit = (g: Gear): boolean => !g.builtin || !!ownFit(g);

/**
 * Setzt „passt zu“ (E-152) in fester Reihenfolge. Standard-Equipment behält seine Art; eigenes behält sie, solange sie
 * gewählt ist, sonst wird es „custom“ und alle gewählten sind weitere Arten.
 */
export function withFits<T extends Pick<Gear, 'type' | 'also' | 'builtin'>>(g: T, chosen: readonly Kind[]): T {
  // Standard-Arten in fester Reihenfolge, eigene (E-165) in der gewählten dahinter.
  const set: Kind[] = [...EQUIPMENT.filter((e) => chosen.includes(e)), ...chosen.filter(isOwnKind)];
  const keep = !!g.builtin || !isEquipment(g.type) || set.includes(g.type);
  const type: GearType = keep ? g.type : 'custom';
  const also = set.filter((e) => e !== type);
  const { also: _, ...rest } = g;
  return { ...rest, type, ...(also.length ? { also } : {}) } as T;
}

/** Neuer Ort startet leer (E-154). */
export const newPlace = (placeId: string, placeName: string): Location => ({
  id: placeId,
  name: placeName,
  sets: [],
  gear: [],
  rules: [],
  v: 3,
});

/** Nimmt Equipment vom Ort und aus seinen Bedingungen; Bedingungen mit weniger als zwei fallen weg. */
export function withoutGear(loc: Location, gearId: string): Location {
  return {
    ...loc,
    gear: loc.gear.filter((g) => g.id !== gearId),
    rules: loc.rules.map((r) => r.filter((x) => x !== gearId)).filter((r) => r.length >= 2),
  };
}

/** Standard-Equipment am Ort an- oder abwählen; Abwählen nimmt es (auch übernommene Doppel) aus Ort und Bedingungen. */
export function toggleBuiltin(loc: Location, b: Builtin): Location {
  const here = loc.gear.filter((g) => g.builtin === b);
  if (!here.length) return { ...loc, gear: [...loc.gear, builtinGear(b)] };
  return here.reduce((l, g) => withoutGear(l, g.id), loc);
}

/** Ändert ein Equipment auf dem gespeicherten Stand des Ortes (B-067), damit schnelle Mehrfachauswahl nichts verliert. */
export const mapGear = (loc: Location, gearId: string, f: (g: Gear) => Gear): Location => ({
  ...loc,
  gear: loc.gear.map((g) => (g.id === gearId ? f(g) : g)),
});

export const withGear = (loc: Location, g: Gear): Location => ({
  ...loc,
  gear: loc.gear.some((x) => x.id === g.id) ? loc.gear.map((x) => (x.id === g.id ? g : x)) : [...loc.gear, g],
});

/** Weicht das Equipment vom leeren ab (Gewichte, Grundgewicht, mehr als ein Stück)? Dann fragt die App vor dem Verwerfen nach (B-038). */
export function hasEntries(g: Gear): boolean {
  const l = g.load;
  if (l.kind === 'none') return g.count > 1;
  if (l.kind === 'fixed' || l.kind === 'bands') return l.items.length > 0;
  const empty = loadFor(l.kind, g.type);
  return !!l.own?.length || (empty.kind === l.kind && l.base !== empty.base);
}

/** Neuer Scheiben-Satz; der erste heißt „50 mm“ (Olympic, E-154). */
export const newSet = (setId: string, setName = STANDARD_SET): PlateSet => ({ id: setId, name: setName, items: [] });

export const withSet = (loc: Location, x: PlateSet): Location => ({
  ...loc,
  sets: loc.sets.some((s) => s.id === x.id) ? loc.sets.map((s) => (s.id === x.id ? x : s)) : [...loc.sets, x],
});

/** Satz löschen; Equipment, das ihn nutzt, fällt auf den Standard-Satz zurück. */
export function withoutSet(loc: Location, setId: string): Location {
  return {
    ...loc,
    sets: loc.sets.filter((s) => s.id !== setId),
    gear: loc.gear.map((g) => {
      if ((g.load.kind !== 'plates' && g.load.kind !== 'stack') || g.load.set !== setId) return g;
      const { set: _, ...load } = g.load;
      return { ...g, load };
    }),
  };
}

/** Kopie eines Ortes mit Equipment, Scheiben-Sätzen und Bedingungen (Spezifikation Profil). */
export const copyPlace = (src: Location, placeId: string, placeName: string): Location => ({ ...src, id: placeId, name: placeName });

/** Eigenes Equipment aller Orte als Geräte für Übungen (E-165): jeder Name einmal (Groß/Klein egal, E-166), nach Namen sortiert. */
export function ownKindsIn(locs: readonly Location[]): OwnKind[] {
  const out: OwnKind[] = [];
  for (const l of locs)
    for (const g of l.gear) {
      const k = !g.builtin && g.name ? ownKind(g.name) : undefined;
      if (k && !out.some((x) => sameKind(x, k))) out.push(k);
    }
  return out.sort((a, b) => a.localeCompare(b, 'en'));
}

/** Symbol eines Geräts: eigenes Equipment zeigt das am Ort gewählte (E-173). */
export function iconOf(locs: readonly Location[], k: Kind): Icon {
  const own = isOwnKind(k) && locs.flatMap((l) => l.gear).find((g) => !g.builtin && !!g.name && sameKind(ownKind(g.name), k));
  return own ? own.icon : kindIcon(kindKey(k));
}

/** Equipment, das dieses Gerät ist oder ersetzt, hat irgendwo Gewichte: Die Übung verhält sich wie mit Gewicht-Gerät (E-165, B-073). */
const ownHasWeights = (locs: readonly Location[], k: OwnKind): boolean =>
  locs.some((l) => l.gear.some((g) => fits(g, k) && g.load.kind !== 'none'));

/** Übungen mit eigenem Equipment als Gerät bekommen „mit Gewichten“ aus dem Equipment (E-165); andere bleiben gleich. */
export function withOwnWeights(list: readonly Exercise[], locs: readonly Location[]): readonly Exercise[] {
  return list.map((e) => {
    if (!e.equipment || !isOwnKind(e.equipment)) return e;
    const w = ownHasWeights(locs, e.equipment);
    return e.ownWeights === w ? e : { ...e, ownWeights: w };
  });
}

/** Trägt außer diesem Equipment noch eigenes Equipment diesen Namen (an irgendeinem Ort)? */
export const ownKindElsewhere = (locs: readonly Location[], k: OwnKind, placeId: string, gearId: string): boolean =>
  locs.some((l) => l.gear.some((g) => !(l.id === placeId && g.id === gearId) && !g.builtin && !!g.name && sameKind(ownKind(g.name), k)));

/** Verweis auf den eigenen Namen `from`; Standard-Verweise behalten ihre Bedeutung beim Umbenennen (B-080). */
const ownRef = (k: Kind, from: Kind): boolean => isOwnKind(k) && sameKind(k, from);

/** Umbenennen nimmt „Nutzbar als“ anderer Equipments mit (E-165). */
export function renameKindAt(loc: Location, from: Kind, to: Kind): Location {
  const hit = (g: Gear) => !!g.also?.some((k) => ownRef(k, from));
  if (!loc.gear.some(hit)) return loc;
  return {
    ...loc,
    gear: loc.gear.map((g) => (hit(g) ? { ...g, also: [...new Set((g.also ?? []).map((k) => (ownRef(k, from) ? to : k)))] } : g)),
  };
}

/** Umbenennen nimmt Gerät und weiteres Equipment einer Übung mit (E-165); undefined = betrifft sie nicht. */
export function renameKindIn(e: Exercise, from: Kind, to: Kind): Exercise | undefined {
  const main = !!e.equipment && ownRef(e.equipment, from);
  const second = !!e.second && ownRef(e.second, from);
  if (!main && !second) return undefined;
  return { ...e, ...(main ? { equipment: to } : {}), ...(second ? { second: to } : {}) };
}

/**
 * Eigenes Equipment umbenennen (E-165): das Equipment selbst und, solange kein anderes eigenes Equipment den alten Namen
 * trägt, „Nutzbar als“ an allen Orten und die Übungen. Liefert nur, was sich ändert; gespeichert wird alles in einem
 * Schritt (B-074, P-19).
 */
export function renameOwnEverywhere(
  locs: readonly Location[],
  exercises: readonly Exercise[],
  placeId: string,
  gearId: string,
  name: string,
): { locations: Location[]; exercises: Exercise[] } {
  const g = locs.find((l) => l.id === placeId)?.gear.find((x) => x.id === gearId);
  if (!g) return { locations: [], exercises: [] };
  const renamed = locs.map((l) => (l.id === placeId ? mapGear(l, gearId, (x) => ({ ...x, name })) : l));
  const from = g.name ? ownKind(g.name) : undefined;
  const to = ownKind(name);
  const follow = !g.builtin && from !== undefined && from !== to && !ownKindElsewhere(locs, from, placeId, gearId);
  const out = follow ? renamed.map((l) => renameKindAt(l, from, to)) : renamed;
  return {
    locations: out.filter((l, i) => l !== locs[i]),
    exercises: follow ? exercises.flatMap((e) => renameKindIn(e, from, to) ?? []) : [],
  };
}
