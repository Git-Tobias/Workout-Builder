// Welche Lasten ein Gerät am Ort möglich macht, und Runden auf Vorhandenes (Doku 14 „Wie die App die Ausstattung nutzt“).
import { MAX_KG } from '../library/exercise';
import { parseDecimal } from '../rules/nuzzo';
import { type Gear, gearFor, type Location, type Need, type Rounding, setFor, type WeightCount } from './location';

/** Rechnen in 10-g-Schritten, damit 1,25 + 2,5 ohne Gleitkomma-Reste aufgeht. */
const UNIT = 100;
const toU = (kg: number) => Math.round(kg * UNIT);
const toKg = (u: number) => u / UNIT;

/**
 * Alle Summen, die sich aus den Stücken bilden lassen (jedes Stück höchstens `count`-mal), ohne 0.
 * `perUse` Stück werden je Verwendung gebraucht: 2 bei Scheiben auf zwei Seiten. Über `max` hört die Suche auf: Schwerer
 * lässt sich keine Last eintragen (B-151).
 */
function sums(items: readonly WeightCount[], perUse: number, max: number): number[] {
  let reach = new Set<number>([0]);
  for (const { kg, count } of items) {
    const uses = Math.floor(count / perUse);
    const step = toU(kg) * perUse;
    const next = new Set(reach);
    for (const s of reach) for (let i = 1; i <= uses && s + i * step <= max; i++) next.add(s + i * step);
    reach = next;
  }
  reach.delete(0);
  return [...reach];
}

const sorted = (u: Iterable<number>) => [...new Set(u)].sort((a, b) => a - b).map(toKg);

/** Scheiben eines Geräts: eigene oder die seines Scheiben-Satzes am Ort (E-154). */
const platesOf = (g: Gear, loc: Location): readonly WeightCount[] =>
  g.load.kind === 'plates' || g.load.kind === 'stack' ? (g.load.own ?? setFor(loc, g)?.items ?? []) : [];

/**
 * Mögliche Gerätelasten in kg, aufsteigend, ohne Körpergewicht.
 * `need` = gleichzeitig benötigte Stücke: bei Einzeln je Gewicht so viele (Double KB, E-127), bei Scheiben je Stück ein
 * eigener Teil der Scheiben (E-166).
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
      // Mehrere Stück gleichzeitig (2 verstellbare Dumbbells) teilen sich die Scheiben (E-166).
      const base = toU(l.base);
      const plates = platesOf(g, loc).map((w) => ({ kg: w.kg, count: Math.floor(w.count / need) }));
      const extra = sums(plates, l.kind === 'plates' ? 2 : 1, toU(MAX_KG) - base);
      return sorted([...(base > 0 ? [base] : []), ...extra.map((s) => base + s)]);
    }
    case 'bands':
      return l.combine === false ? sorted(l.items.map((b) => toU(b.kg))) : sorted(sums(l.items, 1, toU(MAX_KG)));
  }
}

/** Auf eine vorhandene Last runden. Abrunden: die schwerste ≤ Ziel, sonst die leichteste. Aufrunden: die leichteste ≥ Ziel, sonst die schwerste (E-155). */
export function roundTo(target: number, loads: readonly number[], mode: Rounding): number | undefined {
  if (!loads.length) return undefined;
  const eps = 1e-6;
  if (mode === 'down') {
    let best: number | undefined;
    for (const x of loads) if (x <= target + eps) best = x;
    return best ?? loads[0];
  }
  return loads.find((x) => x >= target - eps) ?? loads.at(-1);
}

/**
 * Last einer Übung am Ort: das Gerät der Übung, auf Vorhandenes gerundet mit seiner Rundungsregel.
 * undefined, wenn das Gerät fehlt oder keine Last möglich ist; dann bleibt der eingetragene Wert stehen.
 */
export function roundAt(loc: Location, ex: Need, need: number, kg: number): number | undefined {
  const g = gearFor(loc, ex, need);
  return g ? roundTo(kg, loadsOf(g, loc, need), g.rounding) : undefined;
}

/** Vorhandene Lasten direkt unter und über dem Ziel (E-162, Begründung einer Rundung). */
export function around(loads: readonly number[], target: number): { below?: number; above?: number } {
  const eps = 1e-6;
  const below = [...loads].reverse().find((x) => x < target - eps);
  const above = loads.find((x) => x > target + eps);
  return { ...(below !== undefined ? { below } : {}), ...(above !== undefined ? { above } : {}) };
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

/** Gewichte von–bis in Schritten (Blatt „Gewichte hinzufügen“, E-155); undefined bei Unsinn oder mehr als 60 Werten. */
export function weightRange(from: number, to: number, step: number): number[] | undefined {
  const [first, last, by] = [toU(from), toU(to), toU(step)];
  // Unter 10 g bliebe als Schritt 0 übrig, und die Reihe hörte nie auf (B-150).
  if (first < 1 || last < first || to > MAX_KG || by < 1 || (last - first) / by > 59) return undefined;
  return Array.from({ length: Math.floor((last - first) / by) + 1 }, (_, i) => toKg(first + i * by));
}

/** Getipptes Gewicht auf 10 g genau; undefined, wenn es keine Zahl über 0 bis `MAX_KG` ist. */
export function readKg(text: string): number | undefined {
  const typed = parseDecimal(text);
  const kg = typed === undefined ? 0 : toKg(toU(typed));
  return kg > 0 && kg <= MAX_KG ? kg : undefined;
}

/** Fügt Gewichte mit Anzahl hinzu; vorhandene Gewichte bekommen die neue Anzahl. Aufsteigend sortiert. */
export function mergeWeights(list: readonly WeightCount[], add: readonly number[], count: number): WeightCount[] {
  const map = new Map(list.map((w) => [toU(w.kg), w.count]));
  for (const kg of add) map.set(toU(kg), count);
  return [...map].sort(([a], [b]) => a - b).map(([u, c]) => ({ kg: toKg(u), count: c }));
}
