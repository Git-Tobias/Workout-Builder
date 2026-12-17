// Welche Lasten ein Gerät am Ort möglich macht, und Runden auf Vorhandenes (Doku 14 „Wie die App die Ausstattung nutzt“).
import type { Equipment } from '../library/exercise';
import { type Direction, type Gear, gearFor, type Location, type Rounding, type WeightCount } from './location';

/** Rechnen in 10-g-Schritten, damit 1,25 + 2,5 ohne Gleitkomma-Reste aufgeht. */
const UNIT = 100;
const toU = (kg: number) => Math.round(kg * UNIT);
const toKg = (u: number) => u / UNIT;

/**
 * Alle Summen, die sich aus den Stücken bilden lassen (jedes Stück höchstens `count`-mal), ohne 0.
 * `perUse` Stück werden je Verwendung gebraucht: 2 bei Scheiben auf zwei Seiten.
 */
function sums(items: readonly WeightCount[], perUse = 1): number[] {
  let reach = new Set<number>([0]);
  for (const { kg, count } of items) {
    const uses = Math.floor(count / perUse);
    const step = toU(kg) * perUse;
    const next = new Set(reach);
    for (const s of reach) for (let i = 1; i <= uses; i++) next.add(s + i * step);
    reach = next;
  }
  reach.delete(0);
  return [...reach];
}

const sorted = (u: Iterable<number>) => [...new Set(u)].sort((a, b) => a - b).map(toKg);

/** Scheiben eines Geräts: eigene oder die des Ortes. */
export const platesOf = (g: Gear, loc: Location): readonly WeightCount[] =>
  g.load.kind === 'plates' || g.load.kind === 'stack' ? (g.load.own ?? loc.plates) : [];

/**
 * Mögliche Gerätelasten in kg, aufsteigend, ohne Körpergewicht.
 * `need` = gleichzeitig benötigte Stücke bei festen Gewichten (Double KB braucht 2 × dasselbe Gewicht, E-127).
 */
export function loadsOf(g: Gear, loc: Location, need = 1): number[] {
  const l = g.load;
  switch (l.kind) {
    case 'none':
      return [];
    case 'fixed':
      return sorted(l.items.filter((w) => w.count >= need).map((w) => toU(w.kg)));
    case 'plates':
    case 'stack': {
      const base = toU(l.base);
      const extra = sums(platesOf(g, loc), l.kind === 'plates' ? 2 : 1);
      return sorted([...(base > 0 ? [base] : []), ...extra.map((s) => base + s)]);
    }
    case 'bands':
      return sorted(sums(l.items));
  }
}

/** Auf eine vorhandene Last runden. Abrunden: die schwerste ≤ Ziel, sonst die leichteste. Nächstes: bei Gleichstand leichter. */
export function roundTo(target: number, loads: readonly number[], mode: Rounding): number | undefined {
  if (!loads.length) return undefined;
  const eps = 1e-6;
  if (mode === 'down') {
    let best: number | undefined;
    for (const x of loads) if (x <= target + eps) best = x;
    return best ?? loads[0];
  }
  let best = loads[0] as number;
  for (const x of loads) if (Math.abs(x - target) < Math.abs(best - target) - eps) best = x;
  return best;
}

/**
 * Last einer Übung am Ort: das Gerät der Übung, auf Vorhandenes gerundet mit seiner Rundungsregel.
 * undefined, wenn das Gerät fehlt oder keine Last möglich ist; dann bleibt der eingetragene Wert stehen.
 */
export function roundAt(loc: Location, equipment: Equipment, need: number, kg: number): number | undefined {
  const g = gearFor(loc, equipment);
  return g ? roundTo(kg, loadsOf(g, loc, need), g.rounding) : undefined;
}

/** „Was geht“: leichteste und schwerste Last und kleinster Schritt dazwischen. */
export function range(loads: readonly number[]): { min: number; max: number; step?: number } | undefined {
  const [first] = loads;
  if (first === undefined) return undefined;
  let step: number | undefined;
  for (let i = 1; i < loads.length; i++) {
    const d = toU(loads[i] as number) - toU(loads[i - 1] as number);
    if (step === undefined || d < step) step = d;
  }
  return { min: first, max: loads[loads.length - 1] as number, ...(step === undefined ? {} : { step: toKg(step) }) };
}

/** Gesamtlast mit Körpergewicht: addiert (Weste) oder unterstützt (Hilfsband), Anteil in % (E-099). */
export function totalLoad(gearKg: number, bodyKg: number, bw: { share: number; direction: Direction }): number {
  const body = (bodyKg * bw.share) / 100;
  const total = bw.direction === 'adds' ? body + gearKg : body - gearKg;
  return Math.max(0, Math.round(total * 10) / 10);
}

/**
 * Schnelleingabe für Gewichte: „12 16 24“, „12; 16“, „8-32/4“ (von–bis in Schritten), Komma als Dezimalzeichen
 * („22,5“). Ohne Schritt gilt 2,5 kg. Liefert undefined bei Unsinn oder mehr als 60 Werten.
 */
export function parseWeights(text: string): number[] | undefined {
  const parts = text
    .trim()
    .replace(/,(?=\s|$)/g, ' ')
    .replace(/\s*[–-]\s*/g, '-')
    .replace(/\s*\/\s*/g, '/')
    .split(/[\s;]+/)
    .filter(Boolean);
  if (!parts.length) return undefined;
  const out = new Set<number>();
  const num = String.raw`\d+(?:[.,]\d+)?`;
  const re = new RegExp(`^(${num})(?:-(${num})(?:/(${num}))?)?$`);
  const read = (s: string | undefined) => (s === undefined ? undefined : Number(s.replace(',', '.')));
  for (const p of parts) {
    const m = re.exec(p);
    if (!m) return undefined;
    const from = read(m[1]) as number;
    const to = read(m[2]);
    const step = read(m[3]) ?? 2.5;
    if (to === undefined) out.add(toU(from));
    else {
      if (to < from || step <= 0 || (to - from) / step > 60) return undefined;
      for (let u = toU(from); u <= toU(to); u += toU(step)) out.add(u);
    }
  }
  const list = sorted(out);
  return list.length <= 60 && list.every((kg) => kg > 0 && kg <= 500) ? list : undefined;
}

/** Fügt Gewichte mit Anzahl hinzu; vorhandene Gewichte bekommen die neue Anzahl. Aufsteigend sortiert. */
export function mergeWeights(list: readonly WeightCount[], add: readonly number[], count: number): WeightCount[] {
  const map = new Map(list.map((w) => [toU(w.kg), w.count]));
  for (const kg of add) map.set(toU(kg), count);
  return [...map].sort(([a], [b]) => a - b).map(([u, c]) => ({ kg: toKg(u), count: c }));
}
