// Zusatz bei Körpergewichtsübungen (E-156): Gewicht am Körper (Dip Belt, Weste, Rucksack) oder Hilfe durch Bänder.
// Gewählt wird er im Eintrag des Editors, nicht am Equipment; der Ort liefert nur, was es dort gibt.
import { EXTRA_TYPES, type ExtraType } from '../timer/model';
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

/** Zusatz-Arten eines Equipments: seine eigene (Weste …) und die unter „Als Zusatz“ (E-161). */
export const extraTypesOf = (g: Pick<Gear, 'type' | 'asExtra'>): ExtraType[] => [
  ...(isExtra(g.type) ? [g.type] : []),
  ...(g.asExtra ?? []).filter((t) => t !== g.type),
];

/**
 * Zusatz am Ort, je Art ein Equipment mit Gewichten in der Reihenfolge von EXTRA_TYPES, nur passende Arten: zuerst das
 * eigentliche (Weight Vest für Weste), sonst das erste mit dieser Art „Als Zusatz“ (E-161).
 */
export function extrasAt(loc: Location, allowed: Allowed = EXTRA_TYPES): ExtraSlot[] {
  const usable = loc.gear.filter((g) => g.load.kind !== 'none');
  return EXTRA_TYPES.filter((t) => allowed.includes(t)).flatMap((t) => {
    const gear = usable.find((g) => g.type === t) ?? usable.find((g) => g.asExtra?.includes(t));
    return gear ? [{ type: t, gear }] : [];
  });
}

/**
 * Zusatz am Ort: der gewählte (`via`, auch wenn er inzwischen nicht mehr passt, damit ein gespeicherter Eintrag stimmt),
 * sonst der erste passende dieser Wirkung.
 */
export function extraGear(loc: Location, kind: ExtraKind, via?: ExtraType, allowed: Allowed = EXTRA_TYPES): ExtraSlot | undefined {
  const list = extrasAt(loc).filter((s) => extraKind(s.type) === kind);
  return list.find((s) => s.type === via) ?? list.find((s) => allowed.includes(s.type));
}

/** Mögliche Zusatzlasten am Ort, aufsteigend; leer, wenn es dort nichts Passendes gibt. */
export function extraLoads(loc: Location, kind: ExtraKind, via?: ExtraType, allowed: Allowed = EXTRA_TYPES): number[] {
  const g = extraGear(loc, kind, via, allowed)?.gear;
  return g ? loadsOf(g, loc) : [];
}

/** Zusatz auf Vorhandenes am Ort runden, mit der Rundung des Equipments; undefined ohne passendes Equipment. */
export function roundExtra(
  loc: Location,
  kind: ExtraKind,
  via: ExtraType | undefined,
  kg: number,
  allowed: Allowed = EXTRA_TYPES,
): number | undefined {
  const g = extraGear(loc, kind, via, allowed)?.gear;
  return g ? roundTo(kg, loadsOf(g, loc), g.rounding) : undefined;
}

/** Ohne Ort beginnt ein neuer Zusatz bei 10 kg (E-156). */
const START_KG = 10;

/**
 * Last für einen gewählten Zusatz-Chip: am Ort über dieses Equipment gerundet (bisheriger Wert) bzw. seine leichteste
 * Last (B-055); ohne Ort bleibt der Wert oder es gilt der Startwert, ohne `via`. `kgNow` ist das Ziel; weicht die
 * gerundete Last ab, bleibt es als `want` (E-162).
 */
export function extraLoad(
  loc: Location | undefined,
  t: ExtraType,
  kgNow: number | undefined,
): { kind: ExtraKind; kg: number; via?: ExtraType; want?: number } {
  const kind = extraKind(t);
  if (!loc) return { kind, kg: kgNow ?? START_KG };
  const kg = kgNow === undefined ? extraLoads(loc, kind, t)[0] : roundExtra(loc, kind, t, kgNow);
  const used = kg ?? kgNow ?? START_KG;
  const keep = kgNow !== undefined && Math.abs(used - kgNow) > 1e-6;
  return { kind, kg: used, via: t, ...(keep ? { want: kgNow } : {}) };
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
