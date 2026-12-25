// Wochenziele von Hand (E-083, E-088, E-119, E-144): je Woche der ATP-Name, Einheiten und Minuten und je
// Muster Einheiten, optional mit Wdh-Ziel. Sie sind das Soll für Kalender, Planen und Editor-Bilanz.
import * as z from 'zod/mini';
import { PATTERN_FAMILIES, type PatternFamily } from '../library/exercise';
import { type Parsed, parseWith } from '../parse';

const count = (max: number) => z.number().check(z.int(), z.gte(0), z.lte(max));

const WeekGoalsSchema = z.object({
  /** Montag der Woche „JJJJ-MM-TT“. */
  week: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
  /** ATP-Wochenname wie im Excel, z. B. „Base 2 · W3 · Build“ (E-096). */
  atp: z.exactOptional(z.string().check(z.maxLength(60))),
  units: z.exactOptional(count(21)),
  minutes: z.exactOptional(count(1500)),
  patterns: z.partialRecord(z.enum(PATTERN_FAMILIES), z.object({ units: count(14), reps: z.exactOptional(count(5000)) })),
  v: z.literal(1),
});

export interface PatternGoal {
  readonly units: number;
  readonly reps?: number;
}

export interface WeekGoals {
  readonly week: string;
  readonly atp?: string;
  readonly units?: number;
  readonly minutes?: number;
  readonly patterns: Partial<Record<PatternFamily, PatternGoal>>;
  readonly v: 1;
}

export const parseWeekGoals = (x: unknown): Parsed<WeekGoals> => parseWith(WeekGoalsSchema, x);

export const emptyGoals = (week: string): WeekGoals => ({ week, patterns: {}, v: 1 });

/** „Vorwoche kopieren“ (E-083): alles außer der Woche selbst. */
export function copyGoals(from: WeekGoals, week: string): WeekGoals {
  return { ...from, week };
}

/** Soll je Muster: die Wochenziele, ein Wdh-Ziel allein steht für eine Einheit; ohne Musterziele jedes Muster einmal (E-143). */
export function patternGoals(goals: WeekGoals | undefined): Map<PatternFamily, PatternGoal> {
  const set = PATTERN_FAMILIES.flatMap((f) => {
    const g = goals?.patterns[f];
    return g?.units || g?.reps ? [[f, { ...g, units: g.units || 1 }] as const] : [];
  });
  return new Map(set.length ? set : PATTERN_FAMILIES.map((f) => [f, { units: 1 }]));
}

type Counted = { readonly family: PatternFamily; readonly done: number; readonly planned: number };

/** Offene Muster der Woche und wie viele Einheiten fehlen, weil ihr Soll noch nicht durch Gemachtes und Geplantes gedeckt ist. */
export function openCounts(rows: readonly Counted[], goals: WeekGoals | undefined): Map<PatternFamily, number> {
  const want = patternGoals(goals);
  return new Map(rows.map((r) => [r.family, (want.get(r.family)?.units ?? 0) - r.done - r.planned] as const).filter(([, n]) => n > 0));
}

/**
 * Umfang je ATP-Wochentyp gegenüber einer normalen Woche (Doku 11): Der letzte bekannte Typ im Namen zählt, denn dort steht er
 * („Base 2 · W3 · Deload“).
 */
const WEEK_SHARE: ReadonlyMap<string, number> = new Map([
  ['intro', 0.6],
  ['base', 1],
  ['build', 1],
  ['overload', 1.2],
  ['peak', 1],
  ['race', 0.4],
  ['taper', 0.5],
  ['deload', 0.6],
  ['recovery', 0.4],
  ['test', 0.6],
  ['transition', 0.5],
]);
export const weekShare = (atp = ''): number =>
  atp
    .toLowerCase()
    .split(/[^a-zäöüß]+/)
    .reduce((share, word) => WEEK_SHARE.get(word) ?? share, 1);
