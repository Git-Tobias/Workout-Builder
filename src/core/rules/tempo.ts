// Tempo je Arbeitsgewicht-Bereich (E-099, E-100). Standardwert der Übung = Light; die anderen grob daraus (Doku 12).
import type { Range } from './ranges';

const FACTOR: Record<Range, number> = { heavy: 0.8, moderate: 0.9, light: 1, volume: 1.05 };

/** Auf 0,5 gerundet, mindestens 0,5. */
const half = (x: number) => Math.max(0.5, Math.round(x * 2) / 2);

export function tempoFor(base: number, own: Partial<Record<Range, number>> | undefined, range: Range): number {
  return own?.[range] ?? half(base * FACTOR[range]);
}
