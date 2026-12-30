// Wochenziele von Hand (E-083, E-088, E-119, E-144): je Woche der ATP-Name, Einheiten und Minuten und je
// Muster Einheiten, optional mit Wdh-Ziel. Sie sind das Soll für Kalender, Planen und Editor-Bilanz.
import { PATTERN_FAMILIES, type PatternFamily } from '../library/exercise';
import { type Pause, pausedFamilies, pausedOn } from '../library/pause';
import { DaySchema, type Parsed, parseWith } from '../parse';
import * as z from '../schema';
import { addDays } from './dates';

/** Größte Ziele: je Woche, je Muster und als Wdh-Ziel. */
export const GOAL_MAX = { units: 21, minutes: 1500, pattern: 14, reps: 5000, atp: 60 } as const;

const count = (max: number) => z.number().check(z.int(), z.gte(0), z.lte(max));

const WeekGoalsSchema = z.object({
  /** Montag der Woche. */
  week: DaySchema,
  /** ATP-Wochenname wie im Excel, z. B. „Base 2 · W3 · Build“ (E-096). */
  atp: z.exactOptional(z.string().check(z.maxLength(GOAL_MAX.atp))),
  units: z.exactOptional(count(GOAL_MAX.units)),
  minutes: z.exactOptional(count(GOAL_MAX.minutes)),
  patterns: z.partialRecord(
    z.enum(PATTERN_FAMILIES),
    z.object({ units: count(GOAL_MAX.pattern), reps: z.exactOptional(count(GOAL_MAX.reps)) }),
  ),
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

/** Wochenziele, wie sie gelten: `paused` hat diese Woche kein Ziel, weil es pausiert ist (E-286). Gespeichert wird nur `WeekGoals`. */
export interface WeekAims extends WeekGoals {
  readonly paused?: readonly PatternFamily[];
}

/** Die Ziele einer Woche mit dem, was an ihrem Sonntag pausiert ist. */
export function aimsOf(week: string, goals: WeekGoals | undefined, pauses: readonly Pause[]): WeekAims | undefined {
  const paused = pausedFamilies(pausedOn(addDays(week, 6), pauses));
  return paused.length ? { ...(goals ?? emptyGoals(week)), paused } : goals;
}

export const parseWeekGoals = (x: unknown): Parsed<WeekGoals> => parseWith(WeekGoalsSchema, x);

export const emptyGoals = (week: string): WeekGoals => ({ week, patterns: {}, v: 1 });

/** Steht mehr da als der Name der Woche? */
export const hasGoals = (g: WeekGoals | undefined): g is WeekGoals =>
  !!g && (!!g.units || !!g.minutes || Object.keys(g.patterns).length > 0);

/** Weder Name noch Ziele: Dafür gibt es keinen Eintrag. */
export const isBlank = (g: WeekGoals): boolean => !g.atp && !hasGoals(g);

/** Neuer Name, Ziele bleiben; leer = keiner. */
export function named({ atp: _old, ...rest }: WeekGoals, atp: string | undefined): WeekGoals {
  return atp ? { ...rest, atp } : rest;
}

/** Einheiten eines Musterziels; ein Wdh-Ziel allein steht für eine (E-143, B-331). */
export const unitsOf = (g: PatternGoal | undefined): number => g?.units || (g?.reps ? 1 : 0);

/** Soll je Muster: die Wochenziele, ohne Musterziele jedes Muster einmal (E-143). Pausiertes fällt weg. */
export function patternGoals(goals: WeekAims | undefined): Map<PatternFamily, PatternGoal> {
  const set = PATTERN_FAMILIES.flatMap((f) => {
    const g = goals?.patterns[f];
    const units = unitsOf(g);
    return units ? [[f, { ...g, units }] as const] : [];
  });
  const all = set.length ? set : PATTERN_FAMILIES.map((f) => [f, { units: 1 }] as const);
  return new Map(all.filter(([f]) => !goals?.paused?.includes(f)));
}

type Counted = { readonly family: PatternFamily; readonly done: number; readonly planned: number };

/** Offene Muster der Woche und wie viele Einheiten fehlen, weil ihr Soll noch nicht durch Gemachtes und Geplantes gedeckt ist. */
export function openCounts(rows: readonly Counted[], goals: WeekAims | undefined): Map<PatternFamily, number> {
  const want = patternGoals(goals);
  return new Map(rows.map((r) => [r.family, (want.get(r.family)?.units ?? 0) - r.done - r.planned] as const).filter(([, n]) => n > 0));
}
