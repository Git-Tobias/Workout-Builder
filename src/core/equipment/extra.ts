// Zusatz bei Körpergewichtsübungen (E-156): Gewicht am Körper (Dip Belt, Weste, Rucksack) oder Hilfe durch Bänder.
// Gewählt wird er im Eintrag des Editors, nicht am Equipment; der Ort liefert nur, was es dort gibt.
import type { ExtraType } from '../timer/model';
import { loadsOf, roundTo } from './loads';
import type { Band, Gear, Location } from './location';

export type { ExtraType };
export type ExtraKind = 'added' | 'assist';

/** Feste Reihenfolge der Chips „Zusatz“; Bänder helfen, alles andere kommt dazu. */
export const EXTRA_TYPES: readonly ExtraType[] = ['dipBelt', 'vest', 'backpack', 'band'];
export const extraKind = (t: ExtraType): ExtraKind => (t === 'band' ? 'assist' : 'added');
const isExtra = (t: string): t is ExtraType => (EXTRA_TYPES as readonly string[]).includes(t);

/** Zusatz-Equipment am Ort mit Gewichten, je Art das erste, in der Reihenfolge von EXTRA_TYPES. */
export function extrasAt(loc: Location): Gear[] {
  return EXTRA_TYPES.flatMap((t) => loc.gear.find((g) => g.type === t && g.load.kind !== 'none') ?? []);
}

/** Equipment für einen Zusatz am Ort: das gewählte (`via`), sonst das erste dieser Wirkung. */
export function extraGear(loc: Location, kind: ExtraKind, via?: ExtraType): Gear | undefined {
  const list = extrasAt(loc).filter((g) => isExtra(g.type) && extraKind(g.type) === kind);
  return list.find((g) => g.type === via) ?? list[0];
}

/** Mögliche Zusatzlasten am Ort, aufsteigend; leer, wenn es dort nichts Passendes gibt. */
export function extraLoads(loc: Location, kind: ExtraKind, via?: ExtraType): number[] {
  const g = extraGear(loc, kind, via);
  return g ? loadsOf(g, loc) : [];
}

/** Zusatz auf Vorhandenes am Ort runden, mit der Rundung des Equipments; undefined ohne passendes Equipment. */
export function roundExtra(loc: Location, kind: ExtraKind, via: ExtraType | undefined, kg: number): number | undefined {
  const g = extraGear(loc, kind, via);
  return g ? roundTo(kg, loadsOf(g, loc), g.rounding) : undefined;
}

const U = 100;
/** Höchstens so viele gleiche Bänder in einer Kombination: reicht für jede Praxis und hält die Suche klein. */
const MAX_SAME = 4;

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
    for (const [sum, list] of best)
      for (let i = 1; i <= Math.min(b.count, MAX_SAME); i++) {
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
