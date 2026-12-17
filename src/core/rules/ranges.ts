// Arbeitsgewicht-Bereiche nach Wdh je Satz (E-071, E-074, E-126).

export const RANGES = ['heavy', 'moderate', 'light', 'volume'] as const;
export type Range = (typeof RANGES)[number];

/** Untere und obere Grenze in Wdh; Volume ist nach oben offen. */
export const RANGE_REPS: Record<Range, { readonly min: number; readonly max?: number }> = {
  heavy: { min: 1, max: 6 },
  moderate: { min: 7, max: 12 },
  light: { min: 13, max: 19 },
  volume: { min: 20 },
};

/** Bereich zu einer Wdh-Zahl; bei einem Wdh-Bereich zählt der untere Wert (Doku 12). */
export function rangeForReps(reps: number): Range {
  const r = Math.max(1, Math.floor(reps));
  return RANGES.find((k) => {
    const { min, max } = RANGE_REPS[k];
    return r >= min && (max === undefined || r <= max);
  }) as Range;
}
