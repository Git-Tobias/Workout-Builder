// Fortschritt je Bewegungsmuster (E-203): Einheiten, Mengen und Ziele über eine oder mehrere Wochen. Kurz in Woche und
// Planen, genau im Reiter „Fortschritt“. Gezählt wird nur über `PatternCounter` (P-31).
import { PATTERN_FAMILIES, type Pattern, type PatternFamily, patternsOf } from '../library/exercise';
import { type Amount, addAmount, NO_AMOUNT } from '../workout/balance';
import type { HistoryEntry } from '../workout/history';
import type { PlannedWorkout } from '../workout/plan';
import { addDays, weekStart } from './dates';
import type { PatternGoal, WeekAims } from './goals';
import { loadOf } from './volume';
import { countedItems, countOf, type DayItem, type PatternCounter } from './week';

export interface PartProgress {
  readonly pattern: Pattern;
  /** Workouts mit diesem Muster, gemacht und noch geplant. */
  readonly done: number;
  readonly planned: number;
  readonly amount: Amount;
}

export interface PatternProgress {
  readonly family: PatternFamily;
  readonly done: number;
  readonly planned: number;
  readonly amount: Amount;
  /** Summe der Wochenziele, nur wenn jede Woche welche hat. */
  readonly goal?: PatternGoal;
  /** Im ganzen Zeitraum pausiert (E-286). */
  readonly paused?: true;
  /** Push und Pull nach Richtung, sonst leer. */
  readonly parts: readonly PartProgress[];
  /** Workouts mit diesem Muster, neueste zuerst. */
  readonly items: readonly { readonly item: DayItem; readonly amount: Amount }[];
}

export interface ProgressSources {
  readonly plans: readonly PlannedWorkout[];
  readonly history: readonly HistoryEntry[];
  readonly count: PatternCounter;
  readonly goals: (week: string) => WeekAims | undefined;
  readonly today: string;
}

const amountIn = (e: HistoryEntry, patterns: readonly Pattern[], count: PatternCounter): Amount =>
  patterns.reduce((sum, p) => addAmount(sum, count.done(e).amounts.get(p) ?? NO_AMOUNT), NO_AMOUNT);

/** Ziel über den Zeitraum. Fehlt eine Woche, stünde Gemachtes ohne Ziel gegen ein zu kleines Soll; pausierte zählen 0. */
function goalOf(family: PatternFamily, weeks: readonly (WeekAims | undefined)[]): PatternGoal | undefined {
  if (!weeks.every((w) => w && Object.keys(w.patterns).length > 0)) return undefined;
  const all = weeks.filter((w) => !w?.paused?.includes(family)).map((w) => w?.patterns[family]);
  const units = all.reduce((n, g) => n + (g?.units ?? 0), 0);
  const reps = all.every((g) => g?.reps) ? all.reduce((n, g) => n + (g?.reps ?? 0), 0) : 0;
  return units || reps ? { units, ...(reps ? { reps } : {}) } : undefined;
}

/** `weeks` Wochen bis einschließlich der Woche von `date`, je Familie in fester Reihenfolge. */
export function patternProgress(date: string, weeks: number, src: ProgressSources): PatternProgress[] {
  const { plans, history, count, today } = src;
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  const goals = Array.from({ length: weeks }, (_, i) => src.goals(addDays(from, 7 * i)));
  const items = countedItems(from, addDays(from, 7 * weeks - 1), plans, history, today);

  const sum = (patterns: readonly Pattern[]) => {
    const mine = items
      .filter((it) => countOf(it, count).patterns.some((p) => patterns.includes(p)))
      .map((item) => ({ item, amount: item.kind === 'done' ? amountIn(item.entry, patterns, count) : NO_AMOUNT }));
    const done = mine.filter((x) => x.item.kind === 'done').length;
    const amount = mine.reduce((n, x) => addAmount(n, x.amount), NO_AMOUNT);
    return { mine, done, planned: mine.length - done, amount };
  };

  return PATTERN_FAMILIES.map((family) => {
    const patterns = patternsOf(family);
    const { mine, done, planned, amount } = sum(patterns);
    const goal = goalOf(family, goals);
    const paused = goals.every((w) => w?.paused?.includes(family));
    const parts =
      patterns.length < 2
        ? []
        : patterns.map((pattern) => {
            const { done, planned, amount } = sum([pattern]);
            return { pattern, done, planned, amount };
          });
    return { family, done, planned, amount, ...(goal ? { goal } : {}), ...(paused ? { paused } : {}), parts, items: mine.toReversed() };
  });
}

/** Letzter Tag mit diesem Muster im ganzen Verlauf; nur für Zeilen, die ihn zeigen, denn er zählt Training um Training zurück (E-256). */
export const lastDay = (family: PatternFamily, history: readonly HistoryEntry[], count: PatternCounter): string | undefined =>
  history.toSorted((a, b) => (a.date < b.date ? 1 : -1)).find((h) => count.done(h).families.includes(family))?.date;

/** Für die kurze Übersicht: Muster mit Ziel, Gemachtem oder Geplantem und pausierte. */
export const relevant = (rows: readonly PatternProgress[]): PatternProgress[] =>
  rows.filter((r) => r.goal || r.paused || r.done + r.planned > 0);

/** Einheiten, die weder gemacht noch geplant sind. */
export const missing = (r: PatternProgress): number => Math.max(0, (r.goal?.units ?? 0) - r.done - r.planned);
const repsReached = (r: PatternProgress): boolean => r.amount.reps >= (r.goal?.reps ?? 0);
/** Einheiten und, wenn gesetzt, Wdh geschafft. */
export const reached = (r: PatternProgress): boolean => !!r.goal && r.done >= r.goal.units && repsReached(r);

export interface WeekAmounts {
  /** Montag der Woche. */
  readonly start: string;
  /** Menge je Muster der Familie, in der Reihenfolge von `patternsOf`. */
  readonly amounts: readonly Amount[];
}

/** Gemachtes je Woche, die letzten `weeks` bis zur Woche von `date`. */
export function weeklyAmounts(
  family: PatternFamily,
  date: string,
  weeks: number,
  history: readonly HistoryEntry[],
  count: PatternCounter,
): WeekAmounts[] {
  const patterns = patternsOf(family);
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  const byWeek = new Map(Array.from({ length: weeks }, (_, i) => [addDays(from, 7 * i), patterns.map(() => NO_AMOUNT)]));
  for (const h of history) {
    const start = weekStart(h.date);
    const sums = byWeek.get(start);
    if (sums)
      byWeek.set(
        start,
        sums.map((a, i) => addAmount(a, amountIn(h, patterns.slice(i, i + 1), count))),
      );
  }
  return [...byWeek].map(([start, amounts]) => ({ start, amounts }));
}

/** Belastung je Woche aller Workouts mit diesem Muster (E-214): jedes zählt ganz, denn die Gesamt-RPE gilt für das ganze Workout. */
export function weeklyPatternLoad(
  family: PatternFamily,
  date: string,
  weeks: number,
  history: readonly HistoryEntry[],
  count: PatternCounter,
): number[] {
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  const sums = new Map(Array.from({ length: weeks }, (_, i) => [addDays(from, 7 * i), 0]));
  for (const h of history) {
    const start = weekStart(h.date);
    const sum = sums.get(start);
    if (sum !== undefined && count.done(h).families.includes(family)) sums.set(start, sum + (loadOf(h) ?? 0));
  }
  return [...sums.values()];
}

export type ChartUnit = 'reps' | 'meters' | 'km' | 'minutes';

/** Womit das Balkendiagramm misst: Wdh, sonst Strecke, sonst Zeit; `undefined`, wenn es nichts zu zeigen gibt. */
export function chartUnit(weeks: readonly WeekAmounts[]): ChartUnit | undefined {
  const sums = weeks.map((w) => w.amounts.reduce(addAmount, NO_AMOUNT));
  if (sums.some((a) => a.reps)) return 'reps';
  if (sums.some((a) => a.meters)) return sums.some((a) => a.meters >= 1000) ? 'km' : 'meters';
  return sums.some((a) => a.seconds) ? 'minutes' : undefined;
}

export function inUnit(a: Amount, unit: ChartUnit): number {
  if (unit === 'reps' || unit === 'meters') return a[unit];
  return unit === 'km' ? a.meters / 1000 : a.seconds / 60;
}
