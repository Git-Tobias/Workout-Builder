// Woche und Monat im Kalender (Entwurf KW-Woche, E-095, E-142): je Tag, was geplant und was gemacht ist, und die eine
// Zählung der Muster (P-31). Den Fortschritt je Muster rechnet `progress.ts`.
import { cached } from '../cached';
import { byId, type Exercise, familyOf, type Pattern, type PatternFamily } from '../library/exercise';
import type { Workout } from '../timer/model';
import { type Amount, amounts, balance, doneEntries, patternsIn, workoutFamilies } from '../workout/balance';
import { linkExercises } from '../workout/edit';
import type { LibraryWorkout } from '../workout/find';
import { type HistoryEntry, workedIn } from '../workout/history';
import type { PlannedWorkout } from '../workout/plan';
import { addDays, isoWeek, weekDays, weekStart } from './dates';

export type DayItem =
  | { readonly kind: 'done'; readonly entry: HistoryEntry; readonly workout: Workout }
  | { readonly kind: 'planned'; readonly plan: PlannedWorkout; readonly workout: Workout };

export const dateOf = (it: DayItem): string => (it.kind === 'done' ? it.entry.date : it.plan.date);

/** Alles von `from` bis `to`, je Tag Gemachtes zuerst (nach Ende), dann noch Offenes; ein gemachter Plan erscheint nur einmal, als gemacht. */
export function itemsBetween(from: string, to: string, plans: readonly PlannedWorkout[], history: readonly HistoryEntry[]): DayItem[] {
  const within = (x: { readonly date: string }) => x.date >= from && x.date <= to;
  const doneByPlan = new Set(history.flatMap((h) => (h.planId ? [h.planId] : [])));
  const done = history.filter(within).sort((a, b) => a.endedAt - b.endedAt);
  const open = plans.filter((p) => within(p) && !doneByPlan.has(p.id)).sort((a, b) => a.createdAt - b.createdAt);
  const items: DayItem[] = [
    ...done.map((entry) => ({ kind: 'done' as const, entry, workout: entry.workout })),
    ...open.map((plan) => ({ kind: 'planned' as const, plan, workout: plan.workout })),
  ];
  return items.sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
}

/** Was für Ziele und Fortschritt zählt: Gemachtes und Pläne ab heute. Ein verpasster Plan deckt kein Ziel mehr (E-203). */
export const countedItems = (
  from: string,
  to: string,
  plans: readonly PlannedWorkout[],
  history: readonly HistoryEntry[],
  today: string,
): DayItem[] => itemsBetween(from, to, plans, history).filter((it) => it.kind === 'done' || it.plan.date >= today);

export const dayItems = (date: string, plans: readonly PlannedWorkout[], history: readonly HistoryEntry[]): DayItem[] =>
  itemsBetween(date, date, plans, history);

export type Mark = 'done' | 'planned' | undefined;

/** Was ein Workout zählt: seine Muster, als Familien (größtes zuerst) und mit Richtung, dazu die Menge je Muster. */
export interface CountedPatterns {
  readonly families: readonly PatternFamily[];
  readonly patterns: readonly Pattern[];
  /** Vor dem Workout geschätzt. */
  readonly amounts: ReadonlyMap<Pattern, Amount>;
}

/** Eine Zählung für die ganze App: vor dem Workout nach Plan, danach nach dem Ergebnis (B-131). */
export interface PatternCounter {
  readonly planned: (w: Workout) => CountedPatterns;
  readonly done: (e: HistoryEntry) => CountedPatterns;
}

/** Zählt mit der Bibliothek verknüpft, wie Liste und Briefing. */
export function patternCounter(exercises: readonly Exercise[]): PatternCounter {
  const lib = byId(exercises);
  return {
    planned: cached((x: Workout): CountedPatterns => {
      const w = linkExercises(x, exercises);
      return { families: workoutFamilies(w, lib), patterns: patternsIn(w, lib), amounts: amounts(w, lib) };
    }),
    done: cached((e: HistoryEntry): CountedPatterns => {
      // Freies Training (E-215): Muster ja, Mengen unbekannt.
      if (e.patterns) return { families: [...new Set(e.patterns.map(familyOf))], patterns: e.patterns, amounts: new Map() };
      const w = linkExercises(e.workout, exercises);
      const worked = (i: number) => workedIn(e, i);
      // Module, die nicht mehr dran waren, zählen auch keine Einheit (wie im Verlauf einer Übung, E-181).
      // Ebenso Übungen, die nach einer Korrektur von Hand auf 0 stehen (E-205, B-137). Ohne Korrektur zählt die Einheit: Wer
      // im Timer keine Runde getippt hat, hat trotzdem trainiert.
      const reached = {
        ...w,
        modules: w.modules.flatMap((m, i) => {
          if (!e.results.some((r) => r.moduleIndex === i)) return [];
          const byHand = e.review?.rounds?.[i] !== undefined;
          const off = new Set(doneEntries(m, lib, worked(i)).flatMap((d) => (d.done === 0 && (byHand || d.full > 0) ? [d.entry.id] : [])));
          return [off.size ? { ...m, entries: m.entries.filter((x) => !off.has(x.id)) } : m];
        }),
      };
      return {
        families: workoutFamilies(reached, lib, balance(w, lib, worked)),
        patterns: patternsIn(reached, lib),
        amounts: amounts(w, lib, worked),
      };
    }),
  };
}

/** Muster eines Eintrags, gemacht oder geplant. */
export const countOf = (it: DayItem, count: PatternCounter): CountedPatterns =>
  it.kind === 'done' ? count.done(it.entry) : count.planned(it.workout);
export const familiesOf = (it: DayItem, count: PatternCounter): readonly PatternFamily[] => countOf(it, count).families;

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
