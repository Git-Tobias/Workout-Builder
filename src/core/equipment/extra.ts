// Zusatz bei Körpergewichtsübungen (E-156, E-163): Gewicht dazu (Dip Belt, Weste, Rucksack, Carry) oder Hilfe (Band).
// Immer optional; gewählt im Eintrag des Editors, nicht am Equipment; der Ort liefert nur, was es dort gibt.
import { EXTRA_TYPES, type ExtraType, type Load } from '../timer/model';
import { loadsOf, roundTo } from './loads';
import type { Band, Gear, Location } from './location';

export { EXTRA_TYPES, type ExtraType };
export type ExtraKind = 'added' | 'assist';

export const extraKind = (t: ExtraType): ExtraKind => (t === 'band' ? 'assist' : 'added');
const isExtra = (t: string): t is ExtraType => (EXTRA_TYPES as readonly string[]).includes(t);

/** Zusätze, die zu einer Übung passen (Steckbrief „Zusatz“, E-157); ohne Angabe alle. */
type Allowed = readonly ExtraType[];

/** Ein Zusatz am Ort: die Art und das Equipment, das sie dort stellt. */
export interface ExtraSlot {
  readonly type: ExtraType;
  readonly gear: Gear;
}

/** Was ein Eintrag gewählt hat: die Art und, wenn es mehrere gibt, das Equipment (E-163). */
export type ExtraPick = Pick<Load, 'via' | 'gearId'> | undefined;

/** Zusatz-Arten eines Equipments: seine eigene (Weste …) und die unter „Als Zusatz“ (E-161). */
export const extraTypesOf = (g: Pick<Gear, 'type' | 'asExtra'>): ExtraType[] => [
  ...(isExtra(g.type) ? [g.type] : []),
  ...(g.asExtra ?? []).filter((t) => t !== g.type),
];

/**
 * Alle Equipments einer Zusatz-Art am Ort mit möglichen Gewichten, das eigentliche zuerst, sonst in der Reihenfolge des
 * Ortes (E-163). Ohne mögliche Gewichte zählt Equipment wie fehlendes (B-071, B-072).
 */
export function extraGearsAt(loc: Location, t: ExtraType): Gear[] {
  const list = loc.gear.filter((g) => (g.type === t || !!g.asExtra?.includes(t)) && loadsOf(g, loc).length > 0);
  return [...list.filter((g) => g.type === t), ...list.filter((g) => g.type !== t)];
}

/** Zusatz-Arten am Ort, je Art das erste Equipment, in der Reihenfolge von EXTRA_TYPES; nur passende Arten. */
export function extrasAt(loc: Location, allowed: Allowed = EXTRA_TYPES): ExtraSlot[] {
  return EXTRA_TYPES.filter((t) => allowed.includes(t)).flatMap((t) => {
    const [gear] = extraGearsAt(loc, t);
    return gear ? [{ type: t, gear }] : [];
  });
}

/**
 * Zusatz am Ort: die gewählte Art (`via`, auch wenn sie inzwischen nicht mehr passt, damit ein gespeicherter Eintrag
 * stimmt), sonst die erste passende dieser Wirkung; darin das gewählte Equipment (`gearId`), sonst das erste der Art.
 */
export function extraGear(loc: Location, kind: ExtraKind, pick?: ExtraPick, allowed: Allowed = EXTRA_TYPES): ExtraSlot | undefined {
  const list = extrasAt(loc).filter((s) => extraKind(s.type) === kind);
  const slot = list.find((s) => s.type === pick?.via) ?? list.find((s) => allowed.includes(s.type));
  const chosen = slot && pick?.gearId ? extraGearsAt(loc, slot.type).find((g) => g.id === pick.gearId) : undefined;
  return chosen && slot ? { type: slot.type, gear: chosen } : slot;
}

/** Mögliche Zusatzlasten am Ort, aufsteigend; leer, wenn es dort nichts Passendes gibt. */
export function extraLoads(loc: Location, kind: ExtraKind, pick?: ExtraPick, allowed: Allowed = EXTRA_TYPES): number[] {
  const g = extraGear(loc, kind, pick, allowed)?.gear;
  return g ? loadsOf(g, loc) : [];
}

/** Alle Stufen einer Körpergewichtsübung am Ort, von viel Hilfe (negativ) über nur BW (0) bis viel Zusatzgewicht (E-177). */
export const signedLoads = (loc: Location, pick: ExtraPick, allowed: Allowed): number[] => [
  ...extraLoads(loc, 'assist', pick, allowed)
    .map((x) => -x)
    .reverse(),
  0,
  ...extraLoads(loc, 'added', pick, allowed),
];

/**
 * Zusatz auf Vorhandenes am Ort runden, mit der Rundung des Equipments; undefined = nur Körpergewicht: ohne passendes
 * Equipment, oder wenn 0 kg näher am Ziel liegt als die leichteste Last (0,5 kg mit einer 10-kg-Weste, B-090).
 */
export function roundExtra(
  loc: Location,
  kind: ExtraKind,
  pick: ExtraPick,
  kg: number,
  allowed: Allowed = EXTRA_TYPES,
): number | undefined {
  const g = extraGear(loc, kind, pick, allowed)?.gear;
  const loads = g ? loadsOf(g, loc) : [];
  return g && kg * 2 >= (loads[0] ?? 0) ? roundTo(kg, loads, g.rounding) : undefined;
}

/** Ohne Ort beginnt ein neuer Zusatz bei 10 kg (E-156). */
const START_KG = 10;

/**
 * Last für einen gewählten Zusatz-Chip: am Ort über dieses Equipment gerundet (bisheriger Wert) bzw. seine leichteste
 * Last (B-055), auch wenn der Wert zum Runden zu klein ist (B-090); ohne Ort bleibt der Wert oder es gilt der Startwert. `gearId` = gewähltes Equipment der Art (E-163).
 * `kgNow` ist das Ziel; weicht die gerundete Last ab, bleibt es als `want` (E-162).
 */
export function extraLoad(
  loc: Location | undefined,
  t: ExtraType,
  kgNow: number | undefined,
  gearId?: string,
): { kind: ExtraKind; kg: number; via: ExtraType; gearId?: string; want?: number } {
  const kind = extraKind(t);
  if (!loc) return { kind, kg: kgNow ?? START_KG, via: t };
  const pick = { via: t, ...(gearId ? { gearId } : {}) };
  const rounded = kgNow === undefined ? undefined : roundExtra(loc, kind, pick, kgNow);
  const used = rounded ?? extraLoads(loc, kind, pick)[0] ?? kgNow ?? START_KG;
  const keep = kgNow !== undefined && rounded !== undefined && Math.abs(rounded - kgNow) > 1e-6;
  return { kind, kg: used, ...pick, ...(keep ? { want: kgNow } : {}) };
}

const U = 100;

/**
 * Welche Bänder zusammen `kg` zählen: die wenigsten, bei Gleichstand die in Listenreihenfolge zuerst kommen.
 * Nicht kombinierbar: genau ein Band. undefined, wenn es nicht aufgeht.
 */
export function bandsFor(g: Gear, kg: number): Band[] | undefined {
  if (g.load.kind !== 'bands') return undefined;
  const { items, combine } = g.load;
  const target = Math.round(kg * U);
  if (combine === false) {
    const one = items.find((b) => Math.round(b.kg * U) === target);
    return one ? [one] : undefined;
  }
  let best = new Map<number, Band[]>([[0, []]]);
  for (const b of items) {
    const next = new Map(best);
    const step = Math.round(b.kg * U);
    // So viele gleiche Bänder wie vorhanden, wie in loadsOf (B-056); über dem Ziel hört die Suche auf.
    for (const [sum, list] of best)
      for (let i = 1; i <= b.count; i++) {
        const s = sum + i * step;
        if (s > target) break;
        const cand = [...list, ...Array<Band>(i).fill(b)];
        const have = next.get(s);
        if (!have || cand.length < have.length) next.set(s, cand);
      }
    best = next;
  }
  const out = best.get(target);
  return out?.length ? out : undefined;
}
