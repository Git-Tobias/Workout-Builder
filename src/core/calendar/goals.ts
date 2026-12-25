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

/** Gibt es für die Woche überhaupt ein Soll je Muster? */
const hasPatternGoals = (g: WeekGoals | undefined): g is WeekGoals => !!g && Object.values(g.patterns).some((p) => (p?.units ?? 0) > 0);

type Counted = { readonly family: PatternFamily; readonly done: number; readonly planned: number };

/**
 * Offene Muster der Woche und wie viele Einheiten fehlen: mit Wochenzielen die, deren Soll noch nicht durch Gemachtes und
 * Geplantes gedeckt ist; ohne Wochenziele jedes Muster ohne Einheit (E-143).
 */
export function openCounts(rows: readonly Counted[], goals: WeekGoals | undefined): Map<PatternFamily, number> {
  const want = (r: Counted) => (hasPatternGoals(goals) ? (goals.patterns[r.family]?.units ?? 0) : 1);
  return new Map(rows.map((r) => [r.family, want(r) - r.done - r.planned] as const).filter(([, n]) => n > 0));
}
