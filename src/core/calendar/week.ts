// Woche im Kalender (Entwurf KW-Woche, E-095, E-142): je Tag, was geplant und was gemacht ist, und das
// Muster-Raster „Bewegungsmuster“ (Einheiten je Muster, E-088). Wochenziele (Soll) kommen in M2.5c.
import { type Exercise, PATTERN_FAMILIES, type PatternFamily } from '../library/exercise';
import type { Workout } from '../timer/model';
import { balance, workoutFamilies } from '../workout/balance';
import { linkExercises } from '../workout/edit';
import type { LibraryWorkout } from '../workout/find';
import { type HistoryEntry, workedIn } from '../workout/history';
import type { PlannedWorkout } from '../workout/plan';
import { addDays, isoWeek, weekDays, weekStart } from './dates';

export type DayItem =
  | { readonly kind: 'done'; readonly entry: HistoryEntry; readonly workout: Workout }
  | { readonly kind: 'planned'; readonly plan: PlannedWorkout; readonly workout: Workout };

/** Gemachtes zuerst (nach Ende), dann noch Offenes; ein gemachter Plan erscheint nur einmal, als gemacht. */
export function dayItems(date: string, plans: readonly PlannedWorkout[], history: readonly HistoryEntry[]): DayItem[] {
  const done = history.filter((h) => h.date === date).sort((a, b) => a.endedAt - b.endedAt);
  const doneByPlan = new Set(history.flatMap((h) => (h.planId ? [h.planId] : [])));
  const open = plans.filter((p) => p.date === date && !doneByPlan.has(p.id)).sort((a, b) => a.createdAt - b.createdAt);
  return [
    ...done.map((entry) => ({ kind: 'done' as const, entry, workout: entry.workout })),
    ...open.map((plan) => ({ kind: 'planned' as const, plan, workout: plan.workout })),
  ];
}

export type Mark = 'done' | 'planned' | undefined;

export interface PatternRow {
  readonly family: PatternFamily;
  /** Je Wochentag: gemacht schlägt geplant. */
  readonly days: readonly Mark[];
  /** Einheiten der Woche mit diesem Muster. */
  readonly done: number;
  readonly planned: number;
  /** Gemachte Wdh der Woche (für das optionale Wdh-Ziel, E-088). */
  readonly reps: number;
  /** Letzter Tag mit diesem Muster im ganzen Verlauf. */
  readonly last?: string;
}

/** Was ein gemachtes Workout zählt: seine Muster und die Wdh je Muster. */
export interface DonePatterns {
  readonly families: readonly PatternFamily[];
  readonly reps: ReadonlyMap<PatternFamily, number>;
}

/** Eine Zählung für die ganze App: vor dem Workout nach Plan, danach nach dem Ergebnis (B-131). */
export interface PatternCounter {
  readonly planned: (w: Workout) => readonly PatternFamily[];
  readonly done: (e: HistoryEntry) => DonePatterns;
}

function cached<K extends object, V>(make: (k: K) => V): (k: K) => V {
  const cache = new WeakMap<K, V>();
  return (k) => {
    const v = cache.get(k) ?? make(k);
    cache.set(k, v);
    return v;
  };
}

/** Zählt mit der Bibliothek verknüpft, wie Liste und Briefing. */
export function patternCounter(exercises: readonly Exercise[]): PatternCounter {
  const lib = new Map(exercises.map((e) => [e.id, e]));
  return {
    planned: cached((w: Workout) => workoutFamilies(linkExercises(w, exercises), lib)),
    done: cached((e: HistoryEntry): DonePatterns => {
      const w = linkExercises(e.workout, exercises);
      const totals = balance(w, lib, (i) => workedIn(e, i));
      // Module, die nicht mehr dran waren, zählen auch keine Einheit (wie im Verlauf einer Übung, E-181).
      const reached = { ...w, modules: w.modules.filter((_, i) => e.results.some((r) => r.moduleIndex === i)) };
      return { families: workoutFamilies(reached, lib, totals), reps: new Map(totals.map((t) => [t.family, t.total])) };
    }),
  };
}

/** Muster eines Eintrags am Tag, gemacht oder geplant. */
export const familiesOf = (it: DayItem, count: PatternCounter): readonly PatternFamily[] =>
  it.kind === 'done' ? count.done(it.entry).families : count.planned(it.workout);

/** Raster für sieben Tage, in der festen Reihenfolge der Muster. */
export function weekPatterns(
  days: readonly string[],
  plans: readonly PlannedWorkout[],
  history: readonly HistoryEntry[],
  count: PatternCounter,
): PatternRow[] {
  const items = days.map((d) => dayItems(d, plans, history));
  const last = new Map<PatternFamily, string>();
  for (const h of history) {
    for (const f of count.done(h).families) {
      const l = last.get(f);
      if (!l || h.date > l) last.set(f, h.date);
    }
  }
  return PATTERN_FAMILIES.map((family) => {
    let done = 0;
    let planned = 0;
    let doneReps = 0;
    const marks = items.map((list): Mark => {
      let mark: Mark;
      for (const it of list) {
        if (!familiesOf(it, count).includes(family)) continue;
        if (it.kind === 'done') {
          done++;
          doneReps += count.done(it.entry).reps.get(family) ?? 0;
          mark = 'done';
        } else {
          planned++;
          mark ??= 'planned';
        }
      }
      return mark;
    });
    const l = last.get(family);
    return { family, days: marks, done, planned, reps: doneReps, ...(l ? { last: l } : {}) };
  });
}

export interface Suggestion {
  readonly item: LibraryWorkout;
  /** Muster des Workouts, die diese Woche noch offen sind (weder gemacht noch geplant). */
  readonly open: readonly PatternFamily[];
}

/**
 * „Passt in die Woche“ (Entwurf KW-Planen, E-063): Workouts, die offene Muster abdecken, zuerst die mit den
 * meisten, bei Gleichstand das, was länger nicht gemacht wurde. Nichts wird erzeugt, nur sortiert. Was offen
 * ist, sagt `openFamilies` (goals.ts) mit oder ohne Wochenziele.
 */
export function suggestForWeek(
  items: readonly LibraryWorkout[],
  open: readonly PatternFamily[],
  lastDone: (workoutId: string) => string | undefined,
  limit = 5,
): Suggestion[] {
  const want = new Set(open);
  return items
    .map((item) => ({ item, open: item.families.filter((f) => want.has(f)) }))
    .filter((s) => s.open.length > 0)
    .sort((a, b) => b.open.length - a.open.length || (lastDone(a.item.workout.id) ?? '').localeCompare(lastDone(b.item.workout.id) ?? ''))
    .slice(0, limit);
}

export interface MonthWeek {
  /** Montag der Woche. */
  readonly start: string;
  readonly week: number;
  readonly days: readonly { readonly date: string; readonly inMonth: boolean; readonly mark: Mark }[];
  readonly done: number;
  readonly planned: number;
}

/** Monat als Wochenzeilen (Entwurf KW-Monat): je Tag gemacht schlägt geplant, je Woche die Zahlen. */
export function monthWeeks(month: string, plans: readonly PlannedWorkout[], history: readonly HistoryEntry[]): MonthWeek[] {
  const m = month.slice(0, 7);
  const out: MonthWeek[] = [];
  for (let start = weekStart(`${m}-01`); start.slice(0, 7) <= m; start = addDays(start, 7)) {
    const days = weekDays(start).map((date) => {
      const items = dayItems(date, plans, history);
      const mark: Mark = items.some((i) => i.kind === 'done') ? 'done' : items.length ? 'planned' : undefined;
      return { date, inMonth: date.slice(0, 7) === m, mark, items };
    });
    const inMonth = days.filter((d) => d.inMonth).flatMap((d) => d.items);
    out.push({
      start,
      week: isoWeek(start).week,
      days: days.map(({ date, inMonth: m, mark }) => ({ date, inMonth: m, mark })),
      done: inMonth.filter((i) => i.kind === 'done').length,
      planned: inMonth.filter((i) => i.kind === 'planned').length,
    });
  }
  return out;
}

/** Gemachte Einheiten je Muster in einem Monat („Muster im Dezember“), größtes zuerst, ohne leere. */
export function monthPatterns(
  month: string,
  history: readonly HistoryEntry[],
  counter: PatternCounter,
): { family: PatternFamily; done: number }[] {
  const m = month.slice(0, 7);
  const count = new Map<PatternFamily, number>();
  for (const h of history) if (h.date.startsWith(m)) for (const f of counter.done(h).families) count.set(f, (count.get(f) ?? 0) + 1);
  return PATTERN_FAMILIES.map((family) => ({ family, done: count.get(family) ?? 0 }))
    .filter((r) => r.done > 0)
    .sort((a, b) => b.done - a.done);
}
