// Tempo je Messart und Arbeitsgewicht-Bereich (E-099, E-100, E-159). Grundtempo der Messart = Light; die anderen Bereiche grob daraus (Doku 12).
import { type Exercise, loadKindOf, type TempoMeasure } from '../library/exercise';
import type { Range } from './ranges';

const FACTOR: Record<Range, number> = { heavy: 0.8, moderate: 0.9, light: 1, volume: 1.05 };

/** Vorschlag, solange die Übung kein eigenes Tempo für die Messart hat: Wdh, Cal (Erg), Meter (Lauf) je 10 s. */
export const FALLBACK_TEMPO: Record<TempoMeasure, number> = { reps: 3, calories: 3, meters: 35 };

/** Auf 0,5 gerundet, mindestens 0,5. */
const half = (x: number) => Math.max(0.5, Math.round(x * 2) / 2);

type TempoOf = Pick<Exercise, 'tempo' | 'tempoByRange' | 'equipment' | 'ownWeights' | 'bwTotals'>;

/** Grundtempo der Messart. */
export const baseTempo = (e: TempoOf, m: TempoMeasure): number => e.tempo[m] ?? FALLBACK_TEMPO[m];

/**
 * Vorschlag für einen Bereich, ohne eigenen Wert. Bei Körpergewicht ist das Grundtempo das ohne Zusatz: Ein Bereich mit
 * „BW“ ist gleich schnell, einer mit Zusatz nie schneller (E-174).
 */
export function suggestedTempo(e: TempoOf, m: TempoMeasure, range: Range): number {
  const base = baseTempo(e, m);
  if (loadKindOf(e) !== 'body') return half(base * FACTOR[range]);
  return e.bwTotals?.[range] === undefined || FACTOR[range] >= 1 ? base : half(base * FACTOR[range]);
}

/** Tempo in einer Messart, mit Bereich dessen eigener Wert oder Vorschlag. */
export function tempoAt(e: TempoOf, m: TempoMeasure, range?: Range): number {
  if (!range) return baseTempo(e, m);
  return e.tempoByRange?.[m]?.[range] ?? suggestedTempo(e, m, range);
}

/** Setzt das Tempo; mit Bereich wird nur ein vom Vorschlag abweichender Wert gemerkt. */
export function withTempo<T extends TempoOf>(e: T, m: TempoMeasure, range: Range | undefined, v: number): T {
  if (!range) return { ...e, tempo: { ...e.tempo, [m]: v } };
  const own = { ...e.tempoByRange?.[m] };
  if (v === suggestedTempo(e, m, range)) delete own[range];
  else own[range] = v;
  const all = { ...e.tempoByRange, [m]: own };
  if (!Object.keys(own).length) delete all[m];
  const { tempoByRange: _, ...rest } = e;
  return (Object.keys(all).length ? { ...rest, tempoByRange: all } : rest) as T;
}
