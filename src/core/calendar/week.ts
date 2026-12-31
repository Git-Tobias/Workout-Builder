// Woche und Monat im Kalender (Entwurf KW-Woche, E-095, E-142): je Tag, was geplant und was gemacht ist, und die eine
// Zählung der Muster (P-31). Den Fortschritt je Muster rechnet `progress.ts`.
import { cached } from '../cached';
import { byId, type Exercise, familyOf, type Pattern, type PatternFamily } from '../library/exercise';
import type { Workout } from '../timer/model';
import { type Amount, amounts, balance, doneEntries, type Lib, patternsIn, workoutFamilies, workTime } from '../workout/balance';
import { linkExercises, mainModules, onlyEasy } from '../workout/edit';
import { type HistoryEntry, workedIn } from '../workout/history';
import type { PlannedWorkout } from '../workout/plan';
import { addDays, isoWeek, weekDays, weekStart, weekStarts } from './dates';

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

/** Geplant für einen Tag vor heute und nicht gemacht (B-184). */
export const isMissed = (it: DayItem, today: string): boolean => it.kind === 'planned' && it.plan.date < today;

/** Ohne Workouts nur aus Warm-up und Cool-down: Sie zählen in keiner Statistik (E-338). */
export const counted = <T extends { readonly workout: Workout }>(list: readonly T[]): T[] => list.filter((x) => !onlyEasy(x.workout));

/** Was für Ziele und Fortschritt zählt: Gemachtes und Pläne ab heute. Ein verpasster Plan deckt kein Ziel mehr (E-203). */
export const countedItems = (
  from: string,
  to: string,
  plans: readonly PlannedWorkout[],
  history: readonly HistoryEntry[],
  today: string,
): DayItem[] => counted(itemsBetween(from, to, plans, history)).filter((it) => !isMissed(it, today));

export const dayItems = (date: string, plans: readonly PlannedWorkout[], history: readonly HistoryEntry[]): DayItem[] =>
  itemsBetween(date, date, plans, history);

/** Gemachtes je Woche, die letzten `weeks` bis zur Woche von `date`; leere Wochen bleiben stehen. */
export const inWeeks = (date: string, weeks: number, history: readonly HistoryEntry[]) =>
  weekStarts(date, weeks).map((start) => {
    const end = addDays(start, 6);
    return { start, entries: history.filter((e) => e.date >= start && e.date <= end) };
  });

export type Mark = DayItem['kind'];
/** Je Workout eines Tages ein Zeichen, damit man dieselbe Zahl sieht, die daneben steht; Verpasstes und was nicht zählt, hat keins (B-311, E-338). */
export const marksOf = (items: readonly DayItem[], today: string): Mark[] =>
  counted(items).flatMap((it) => (isMissed(it, today) ? [] : it.kind));

/** Was ein Workout zählt: seine Muster, als Familien (größtes zuerst) und mit Richtung, dazu Menge und Arbeitszeit je Muster. */
export interface CountedPatterns {
  readonly families: readonly PatternFamily[];
  readonly patterns: readonly Pattern[];
  /** Vor dem Workout geschätzt. */
  readonly amounts: ReadonlyMap<Pattern, Amount>;
  /** In s; fehlt ein Muster, ist seine Menge unbekannt. */
  readonly work: ReadonlyMap<Pattern, number>;
  /** Kennungen der Übungen außerhalb von Warm-up und Cool-down, ohne Kennung ihr Name. */
  readonly exercises: ReadonlySet<string>;
}

/** Eine Zählung für die ganze App: vor dem Workout nach Plan, danach nach dem Ergebnis (B-131). */
export interface PatternCounter {
  readonly planned: (w: Workout) => CountedPatterns;
  readonly done: (e: HistoryEntry) => CountedPatterns;
}

const exercisesIn = (w: Workout): Set<string> => new Set(mainModules(w).flatMap((m) => m.entries.map((e) => e.exerciseId ?? e.name)));

/** Zählt mit der Bibliothek verknüpft, wie Liste und Briefing. */
export function patternCounter(exercises: readonly Exercise[], lib: Lib = byId(exercises)): PatternCounter {
  return {
    planned: cached((x: Workout): CountedPatterns => {
      const w = linkExercises(x, exercises);
      return {
        families: workoutFamilies(w, lib),
        patterns: patternsIn(w, lib),
        amounts: amounts(w, lib),
        work: workTime(w, lib),
        exercises: exercisesIn(w),
      };
    }),
    done: cached((e: HistoryEntry): CountedPatterns => {
      // Freies Training (E-215): Muster ja, Mengen unbekannt.
      if (e.patterns) {
        const families = [...new Set(e.patterns.map(familyOf))];
        return { families, patterns: e.patterns, amounts: new Map(), work: new Map(), exercises: new Set() };
      }
      const w = linkExercises(e.workout, exercises);
      const worked = (i: number) => workedIn(e, i);
      // Module, die nicht mehr dran waren, zählen auch keine Einheit (wie im Verlauf einer Übung, E-181).
      // Ebenso Übungen, die nach einer Korrektur von Hand auf 0 stehen (E-205, B-137). Ohne Korrektur zählt die Einheit: Wer
      // im Timer keine Runde getippt hat, hat trotzdem trainiert. Ein Einschub zählt nur, wenn er dran war (B-241).
      const reached = {
        ...w,
        modules: w.modules.flatMap((m, i) => {
          if (!e.results.some((r) => r.moduleIndex === i)) return [];
          const byHand = e.review?.rounds?.[i] !== undefined;
          const off = new Set(
            doneEntries(m, lib, worked(i)).flatMap((d) => (d.done === 0 && (byHand || d.full > 0 || d.entry.insert) ? [d.entry.id] : [])),
          );
          return [off.size ? { ...m, entries: m.entries.filter((x) => !off.has(x.id)) } : m];
        }),
      };
      return {
        families: workoutFamilies(reached, lib, balance(w, lib, worked)),
        patterns: patternsIn(reached, lib),
        amounts: amounts(w, lib, worked),
        work: workTime(w, lib, worked),
        exercises: exercisesIn(reached),
      };
    }),
  };
}

/** Muster eines Eintrags, gemacht oder geplant. */
export const countOf = (it: DayItem, count: PatternCounter): CountedPatterns =>
  it.kind === 'done' ? count.done(it.entry) : count.planned(it.workout);
export const familiesOf = (it: DayItem, count: PatternCounter): readonly PatternFamily[] => countOf(it, count).families;

export interface MonthWeek {
  /** Montag der Woche. */
  readonly start: string;
  readonly week: number;
  readonly days: readonly { readonly date: string; readonly inMonth: boolean; readonly marks: readonly Mark[] }[];
}

export interface Month {
  readonly weeks: readonly MonthWeek[];
  /** Nur Tage des Monats; die Zahlen einer ganzen Woche rechnet `volume` (E-309). */
  readonly done: number;
  readonly planned: number;
}

/** Monat als Wochenzeilen (Entwurf KW-Monat): je Tag die Zeichen seiner Workouts. */
export function monthOf(date: string, plans: readonly PlannedWorkout[], history: readonly HistoryEntry[], today: string): Month {
  const m = date.slice(0, 7);
  const inMonth = (d: string) => d.slice(0, 7) === m;
  const first = weekStart(`${m}-01`);
  const all = counted(itemsBetween(first, addDays(first, 41), plans, history));
  const onDay = (d: string) => all.filter((it) => dateOf(it) === d);
  const weeks: MonthWeek[] = [];
  for (let start = first; start.slice(0, 7) <= m; start = addDays(start, 7))
    weeks.push({
      start,
      week: isoWeek(start).week,
      days: weekDays(start).map((d) => ({ date: d, inMonth: inMonth(d), marks: marksOf(onDay(d), today) })),
    });
  const mine = all.filter((it) => inMonth(dateOf(it)));
  return {
    weeks,
    done: mine.filter((it) => it.kind === 'done').length,
    planned: mine.filter((it) => it.kind === 'planned' && !isMissed(it, today)).length,
  };
}
