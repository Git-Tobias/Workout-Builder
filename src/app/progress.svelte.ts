// Fortschritt je Muster aus den geladenen Daten (E-203) und was im Reiter „Fortschritt“ zuletzt gewählt war.
import { type PatternProgress, patternProgress, type WeekAmounts, weeklyAmounts } from '../core/calendar/progress';
import { type PatternCounter, patternCounter } from '../core/calendar/week';
import type { PatternFamily } from '../core/library/exercise';
import type { PlannedWorkout } from '../core/workout/plan';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import { currentDay } from './today.svelte';

export const SPANS = [1, 4, 12] as const;
export type Span = (typeof SPANS)[number];

/** Bleibt bis zum Schließen der App: Zurück aus einem Workout führt an dieselbe Stelle. */
class ProgressView {
  span = $state<Span>(4);
  /** Aufgeklapptes Muster und ob seine Workouts alle dastehen (B-135). */
  open = $state<PatternFamily | undefined>();
  allWorkouts = $state(false);

  show(f: PatternFamily | undefined): void {
    this.open = f;
    this.allWorkouts = false;
  }
}
export const progressView = new ProgressView();

const count = $derived.by((): PatternCounter => patternCounter(library.exercises));

/** `weeks` Wochen bis zur Woche von `date`; ohne den Plan, der gerade angepasst wird, zählt `list`. */
export const progressOf = (date: string, weeks: number, list: readonly PlannedWorkout[] = plans.list): PatternProgress[] =>
  patternProgress(date, weeks, { plans: list, history: historyLog.list, count, goals: (w) => goals.get(w), today: currentDay.iso });

export const weeksOf = (family: PatternFamily, date: string, weeks: number): WeekAmounts[] =>
  weeklyAmounts(family, date, weeks, historyLog.list, count);
