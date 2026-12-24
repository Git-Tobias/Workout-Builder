// Max-Wdh je %1RM nach Nuzzo et al. 2024 (Sports Med 54:303–321), wie im ATP (`tbl_Intensitaet`, E-076).
// Mittelwerte je 2,5 %-Stufe; gilt für alle Übungen außer Bankdrücken und Beinpresse.
import type { Range } from './ranges';

/** [%1RM, mittlere Max-Wdh bei RPE 10], absteigend nach %1RM. */
export const NUZZO_MEAN: readonly (readonly [number, number])[] = [
  [100, 1],
  [97.5, 2.14],
  [95, 3.28],
  [92.5, 4.11],
  [90, 4.94],
  [87.5, 6.045],
  [85, 7.15],
  [82.5, 8.45],
  [80, 9.75],
  [77.5, 11.06],
  [75, 12.37],
  [72.5, 13.585],
  [70, 14.8],
  [67.5, 15.955],
  [65, 17.11],
  [62.5, 18.32],
  [60, 19.53],
  [57.5, 20.98],
  [55, 22.43],
  [52.5, 24.21],
  [50, 25.99],
  [47.5, 28.18],
  [45, 30.37],
  [42.5, 33.06],
  [40, 35.75],
];

/**
 * Intensität für Wdh mit Reserve (wie im ATP, „H: Intensität berechnet“): die höchste %1RM-Stufe,
 * deren mittlere Max-Wdh mindestens Wdh + RIR erreicht. Darunter 40 %.
 */
export function percentFor(reps: number, rir: number): number {
  const need = reps + rir;
  for (const [pct, mean] of NUZZO_MEAN) if (mean >= need) return pct;
  return 40;
}

/** Mehr Wdh samt Reserve kennt die Tabelle nicht: Auch mit 40 % schafft man im Mittel nur so viele am Stück. */
export const MAX_REPS = 35.75;

/** Startwerte aus dem 1RM (E-073): je Bereich typische Wdh mit 2 Wdh Reserve (Doku 12, Tabelle Arbeitsgewichte). */
export const START_REPS: Record<Range, number> = { heavy: 5, moderate: 10, light: 15, volume: 22 };
export const START_RIR = 2;

/** Abrunden auf die Schrittweite (Standard 2,5 kg wie Liftosaur); auf Vorhandenes rundet die Ausstattung. */
export function roundDown(kg: number, step = 2.5): number {
  return Math.floor(kg / step + 1e-9) * step;
}

export function startWeights(oneRmKg: number, step = 2.5): Record<Range, number> {
  const at = (r: Range) => roundDown((oneRmKg * percentFor(START_REPS[r], START_RIR)) / 100, step);
  return { heavy: at('heavy'), moderate: at('moderate'), light: at('light'), volume: at('volume') };
}

/** Liest „22,5“ oder „22.5“; leer oder Unsinn = undefined. */
export function parseDecimal(text: string): number | undefined {
  const t = text.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return undefined;
  return Number(t);
}
