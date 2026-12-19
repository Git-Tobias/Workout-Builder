// Equipment-Katalog und Orte getrennt (E-151): jedes Equipment einmal im Katalog, Gewichte und Anzahl je Ort,
// Bedingungen „nur eins gleichzeitig“ je Ort. Die übrige App rechnet weiter mit der aufgelösten Ansicht `Location`.
import * as z from 'zod/mini';
import { EQUIPMENT, type Equipment } from '../library/exercise';
import {
  BUILTIN,
  type Builtin,
  count,
  DIRECTIONS,
  GEAR_TYPES,
  type Gear,
  type GearType,
  LOAD_KINDS,
  type Load,
  type LoadKind,
  LoadSchema,
  type Location,
  loadFor,
  newGear,
  ROUNDINGS,
} from './location';

export const ICONS = [...BUILTIN, 'generic'] as const;
export type Icon = (typeof ICONS)[number];

const id = z.string().check(z.minLength(1));
const name = z.string().check(z.minLength(1), z.maxLength(40));

/** Ein Equipment im Katalog: was es ist und wie gerechnet wird; gilt an allen Orten. */
export const GearDefSchema = z.object({
  id,
  builtin: z.optional(z.enum(BUILTIN)),
  /** Eigene Art, die Übungen brauchen („passt zu“); „custom“ = keine. Bei eingebautem fest. */
  type: z.enum(GEAR_TYPES),
  /** Weitere Arten, die es erfüllt (E-152). */
  also: z.optional(z.array(z.enum(EQUIPMENT)).check(z.maxLength(EQUIPMENT.length))),
  /** Eigener Name; eingebautes Equipment heißt ohne Namen wie eingebaut (i18n). */
  name: z.optional(name),
  icon: z.enum(ICONS),
  kind: z.enum(LOAD_KINDS),
  rounding: z.enum(ROUNDINGS),
  portable: z.boolean(),
  bodyweight: z.optional(z.object({ share: z.number().check(z.int(), z.gte(5), z.lte(100)), direction: z.enum(DIRECTIONS) })),
  hidden: z.boolean(),
  v: z.literal(1),
});
export type GearDef = z.infer<typeof GearDefSchema>;

/** Equipment an einem Ort: Anzahl (ohne Gewichte) bzw. die Gewichte dort. */
const PlaceGearSchema = z.object({ gear: id, count, load: LoadSchema });
export type PlaceGear = z.infer<typeof PlaceGearSchema>;

export const PlaceSchema = z.object({
  id,
  name,
  /** Bis 80 alte Geräte plus Hantelscheiben passen bei der Übernahme (B-042); Spielraum für mehr. */
  gear: z.array(PlaceGearSchema).check(z.maxLength(100)),
  /** Je Bedingung die Equipments, von denen nur eins gleichzeitig nutzbar ist (mindestens 2). */
  rules: z.array(z.array(id).check(z.minLength(2), z.maxLength(20))).check(z.maxLength(20)),
  v: z.literal(2),
});
export type Place = z.infer<typeof PlaceSchema>;

const FITS: Partial<Record<Builtin, GearType>> = { runSurface: 'run', treadmill: 'run' };

export const builtinId = (b: Builtin): string => `eq-${b}`;

/** Eingebautes Equipment mit den Vorgaben aus Doku 14 (Gewichtsart, tragbar, Körpergewicht). */
export function builtinDef(b: Builtin): GearDef {
  const type = FITS[b] ?? (b as GearType);
  return defFrom(newGear(builtinId(b), type), { builtin: b, icon: b });
}

/** Eigenes Equipment; ohne Gewichtsart nur vorhanden. */
export function newDef(defId: string, defName: string, icon: Icon, type: GearType, kind: LoadKind): GearDef {
  const g = newGear(defId, type);
  return defFrom({ ...g, load: loadFor(kind, type) }, { name: defName, icon });
}

function defFrom(g: Gear, extra: Pick<GearDef, 'icon'> & Partial<GearDef>): GearDef {
  return {
    id: g.id,
    type: g.type,
    kind: g.load.kind,
    rounding: g.rounding,
    portable: g.portable,
    ...(g.bodyweight ? { bodyweight: g.bodyweight } : {}),
    hidden: false,
    v: 1,
    ...extra,
  };
}

/** Katalog aus gespeicherten Einträgen; fehlendes eingebautes Equipment kommt mit Vorgaben dazu. */
export function withBuiltins(saved: readonly GearDef[]): GearDef[] {
  const have = new Set(saved.map((d) => d.id));
  return [...saved, ...BUILTIN.filter((b) => !have.has(builtinId(b))).map(builtinDef)];
}

export const placeGearFor = (def: GearDef): PlaceGear => ({ gear: def.id, count: 1, load: loadFor(def.kind, def.type) });

/** Gilt die Gewichtsart des Katalogs nicht mehr, zählen die alten Gewichte am Ort nicht (Spezifikation Profil). */
export const loadAt = (pg: PlaceGear, def: GearDef): Load => (pg.load.kind === def.kind ? pg.load : loadFor(def.kind, def.type));

/** Aufgelöste Ansicht eines Ortes für Rechnen, Editor und Steckbrief. Hantelscheiben werden zu den Scheiben des Ortes. */
export function resolvePlace(place: Place, defs: ReadonlyMap<string, GearDef>): Location {
  let plates: Location['plates'] = [];
  const gear: Gear[] = [];
  for (const pg of place.gear) {
    const d = defs.get(pg.gear);
    if (!d) continue;
    const load = loadAt(pg, d);
    if (d.type === 'plates') {
      if (load.kind === 'fixed') plates = load.items;
      continue;
    }
    gear.push({
      id: d.id,
      type: d.type,
      ...(d.also?.length ? { also: d.also } : {}),
      ...(d.builtin ? { builtin: d.builtin } : {}),
      ...(d.name ? { name: d.name } : {}),
      count: pg.count,
      load,
      rounding: d.rounding,
      portable: d.portable,
      ...(d.bodyweight ? { bodyweight: d.bodyweight } : {}),
    });
  }
  return { id: place.id, name: place.name, plates, gear, rules: place.rules, v: 1 };
}

const isEquipment = (t: GearType): t is Equipment => (EQUIPMENT as readonly GearType[]).includes(t);

/** Eigene Art, wenn sie eine Übungsart ist (Weste, Loading Pin … haben keine). */
export const ownFit = (def: GearDef): Equipment | undefined => (isEquipment(def.type) ? def.type : undefined);

/** Alle Arten, die das Equipment erfüllt („passt zu“, E-152), eigene zuerst. */
export const fitsOf = (def: GearDef): Equipment[] => {
  const own = ownFit(def);
  return [...(own ? [own] : []), ...(def.also ?? [])];
};

/**
 * Setzt „passt zu“ (E-152) in fester Reihenfolge. Eingebautes behält seine Art; eigenes behält sie, solange sie gewählt
 * ist, sonst wird es „custom“ und alle gewählten sind weitere Arten. Hantelscheiben passen zu keiner Übung.
 */
export function withFits(def: GearDef, chosen: readonly Equipment[]): GearDef {
  // Hantelscheiben werden am Ort zum Scheibenvorrat, nie zu einem Gerät für Übungen (B-046).
  if (def.type === 'plates') return def;
  const set = EQUIPMENT.filter((e) => chosen.includes(e));
  const keep = def.builtin || !isEquipment(def.type) || set.includes(def.type);
  const type: GearType = keep ? def.type : 'custom';
  const also = set.filter((e) => e !== type);
  const { also: _, ...rest } = def;
  return { ...rest, type, ...(also.length ? { also } : {}) };
}

export const newPlace = (placeId: string, placeName: string): Place => ({ id: placeId, name: placeName, gear: [], rules: [], v: 2 });

/** Nimmt Equipment vom Ort und aus seinen Bedingungen; Bedingungen mit weniger als zwei fallen weg. */
export function withoutGear(place: Place, defId: string): Place {
  return {
    ...place,
    gear: place.gear.filter((g) => g.gear !== defId),
    rules: place.rules.map((r) => r.filter((x) => x !== defId)).filter((r) => r.length >= 2),
  };
}

/** Auswahl am Ort übernehmen: Vorhandenes behält seine Gewichte, Neues kommt leer dazu. */
export function withSelection(place: Place, ids: readonly string[], defs: ReadonlyMap<string, GearDef>): Place {
  let next: Place = place;
  for (const g of place.gear) if (!ids.includes(g.gear)) next = withoutGear(next, g.gear);
  const have = new Set(next.gear.map((g) => g.gear));
  const added = ids.flatMap((i) => {
    const d = defs.get(i);
    return d && !have.has(i) ? [placeGearFor(d)] : [];
  });
  return { ...next, gear: [...next.gear, ...added] };
}

/** Weicht der Eintrag am Ort vom leeren ab (Gewichte, Grundgewicht, mehr als ein Stück)? Dann fragt die App vor dem Verwerfen nach (B-038). */
export function hasEntries(pg: PlaceGear, def: GearDef): boolean {
  const l = pg.load;
  if (l.kind === 'none') return pg.count > 1;
  if (l.kind === 'fixed' || l.kind === 'bands') return l.items.length > 0;
  const empty = loadFor(l.kind, def.type);
  return !!l.own?.length || (empty.kind === l.kind && l.base !== empty.base);
}

/**
 * Übernahme der alten Orte (je Ort eigene Geräte) in Katalog und Orte (E-151).
 * Je Art (eigene: je Name) ein Eintrag mit den Einstellungen vom ersten Ort; weicht ein späteres Gerät in der Gewichtsart ab
 * oder gibt es es am selben Ort zweimal, wird es ein eigener Eintrag, damit keine Gewichte verloren gehen (B-039).
 */
export function migrateLocations(old: readonly Location[], newId: () => string): { defs: GearDef[]; places: Place[] } {
  const defs: GearDef[] = [];
  const places: Place[] = [];
  const platesDef = builtinDef('plates');
  for (const loc of old) {
    const used = new Set<string>();
    const gear: PlaceGear[] = [];
    for (const g of loc.gear) {
      const key = g.type === 'custom' ? undefined : (g.type as Builtin);
      let def = defs.find(
        (d) => d.kind === g.load.kind && !used.has(d.id) && (key ? d.builtin === key : d.type === 'custom' && d.name === g.name),
      );
      if (!def) {
        const fresh = key && !defs.some((d) => d.id === builtinId(key)) ? builtinId(key) : newId();
        def = defFrom(
          { ...g, id: fresh },
          { icon: key ?? 'generic', ...(key ? { builtin: key } : {}), ...(g.name ? { name: g.name } : {}) },
        );
        defs.push(def);
      }
      used.add(def.id);
      gear.push({ gear: def.id, count: g.count, load: g.load });
    }
    if (loc.plates.length) {
      if (!defs.includes(platesDef)) defs.push(platesDef);
      gear.push({ gear: platesDef.id, count: 1, load: { kind: 'fixed', items: loc.plates } });
    }
    places.push({ id: loc.id, name: loc.name, gear, rules: [], v: 2 });
  }
  return { defs, places };
}

/** Kopie eines Ortes mit Auswahl, Gewichten und Bedingungen (Spezifikation Profil). */
export const copyPlace = (src: Place, placeId: string, placeName: string): Place => ({ ...src, id: placeId, name: placeName });
