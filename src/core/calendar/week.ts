// Woche im Kalender (Entwurf KW-Woche, E-095, E-142): je Tag, was geplant und was gemacht ist, und das
// Muster-Raster „Muster der Woche“ (MC-Einheiten je Muster, E-088). Wochenziele (Soll) kommen in M2.5c.
import { type Exercise, PATTERN_FAMILIES, type PatternFamily } from '../library/exercise';
import type { Workout } from '../timer/model';
import { workoutFamilies } from '../workout/balance';
import { linkExercises } from '../workout/edit';
import type { HistoryEntry } from '../workout/history';
import type { PlannedWorkout } from '../workout/plan';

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
  /** MC-Einheiten der Woche mit diesem Muster. */
  readonly done: number;
  readonly planned: number;
  /** Letzter Tag mit diesem Muster im ganzen Verlauf. */
  readonly last?: string;
}

/** Muster eines Workouts, mit der Bibliothek verknüpft (wie Liste und Briefing). */
export function familiesWith(exercises: readonly Exercise[]): (w: Workout) => readonly PatternFamily[] {
  const lib = new Map(exercises.map((e) => [e.id, e]));
  const cache = new WeakMap<Workout, readonly PatternFamily[]>();
  return (w) => {
    let f = cache.get(w);
    if (!f) {
      f = workoutFamilies(linkExercises(w, exercises), lib);
      cache.set(w, f);
    }
    return f;
  };
}

/** Raster für sieben Tage, in der festen Reihenfolge der Muster. */
export function weekPatterns(
  days: readonly string[],
  plans: readonly PlannedWorkout[],
  history: readonly HistoryEntry[],
  families: (w: Workout) => readonly PatternFamily[],
): PatternRow[] {
  const items = days.map((d) => dayItems(d, plans, history));
  const last = new Map<PatternFamily, string>();
  for (const h of history) {
    for (const f of families(h.workout)) {
      const l = last.get(f);
      if (!l || h.date > l) last.set(f, h.date);
    }
  }
  return PATTERN_FAMILIES.map((family) => {
    let done = 0;
    let planned = 0;
    const marks = items.map((list): Mark => {
      let mark: Mark;
      for (const it of list) {
        if (!families(it.workout).includes(family)) continue;
        if (it.kind === 'done') {
          done++;
          mark = 'done';
        } else {
          planned++;
          mark ??= 'planned';
        }
      }
      return mark;
    });
    const l = last.get(family);
    return { family, days: marks, done, planned, ...(l ? { last: l } : {}) };
  });
}
