// Fortschritt je Muster aus den geladenen Daten (E-203) und was im Reiter „Fortschritt“ zuletzt gewählt war.

import { cached } from '../core/cached';
import type { GoalKey, Share } from '../core/calendar/goal-table';
import { type Neighbour, neighbours } from '../core/calendar/neighbours';
import { type ChartUnit, lastDay, type PatternProgress, type PatternWeek, patternProgress, weeklyPattern } from '../core/calendar/progress';
import { type PeriodSets, rangeSets, type WeekSets, weeklySets } from '../core/calendar/sets';
import {
  type Average,
  type DayLoad,
  dayLoad,
  easyRpeGuess,
  expectedLoad,
  type LoadSources,
  rpeGuess,
  type Volume,
  type VolumeMeasure,
  type VolumeSources,
  volume,
  type WeekVolume,
  weekAverage,
  weeklyVolume,
} from '../core/calendar/volume';
import type { PatternFamily } from '../core/library/exercise';
import type { Region } from '../core/library/region';
import type { Range } from '../core/rules/ranges';
import type { Workout } from '../core/timer/model';
import { easySecs, workoutSec } from '../core/workout/balance';
import { linkExercises } from '../core/workout/edit';
import type { PlannedWorkout } from '../core/workout/plan';
import { counter, setsIn } from './counted.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { aims } from './pauses.svelte';
import { plans } from './plans.svelte';
import { currentDay } from './today.svelte';

export const SPANS = [1, 4, 12] as const;
export type Span = (typeof SPANS)[number];

export type Measure = 'units' | VolumeMeasure | 'sets';
export type PatternMeasure = ChartUnit | 'load' | 'sets';

/** Bleibt bis zum Schließen der App: Zurück aus einem Workout führt an dieselbe Stelle. */
class ProgressView {
  span = $state<Span>(4);
  /** Aufgeklapptes Muster und ob seine Workouts alle dastehen (B-135). */
  open = $state<PatternFamily | undefined>();
  allWorkouts = $state(false);
  /** Karte „Bewegungsmuster“ nach Einheiten, Bereichen oder als Figur (E-324, E-328), und die gewählte Region (E-291). */
  view = $state<'units' | 'ranges' | 'figure'>('units');
  region = $state<Region | undefined>();
  /** Bereich, dessen Sätze die Figur zeigt; ohne ihn die Arbeitszeit (E-321). */
  range = $state<Range | undefined>();
  /** Was das Diagramm aller Workouts zeigt (E-208, E-328), und seine gewählte Woche (ihr Montag). */
  measure = $state<Measure>('minutes');
  week = $state<string | undefined>();
  /** Dasselbe im aufgeklappten Muster. */
  patternMeasure = $state<PatternMeasure>('sets');
  patternWeek = $state<string | undefined>();

  show(f: PatternFamily | undefined): void {
    this.open = f;
    if (f && this.view === 'figure') this.view = 'ranges';
    this.allWorkouts = false;
    this.patternWeek = undefined;
  }
  /** Ein anderer Zeitraum beginnt ohne gewählte Woche. */
  clearWeeks(): void {
    this.week = undefined;
    this.patternWeek = undefined;
  }
}
export const progressView = new ProgressView();

/** `weeks` Wochen bis zur Woche von `date`; ohne den Plan, der gerade angepasst wird, zählt `list`. */
export const progressOf = (date: string, weeks: number, list: readonly PlannedWorkout[] = plans.list): PatternProgress[] =>
  patternProgress(date, weeks, {
    plans: list,
    history: historyLog.list,
    count: counter(),
    goals: aims,
    today: currentDay.iso,
  });

/** Sätze mit Gewicht über `weeks` Wochen bis zur Woche von `date` (E-321). */
export const setsOf = (date: string, weeks: number): PeriodSets => rangeSets(date, weeks, historyLog.list, setsIn(), currentDay.iso);

export const weekSetsOf = (date: string, weeks: number): WeekSets[] => weeklySets(date, weeks, historyLog.list, setsIn());

export const lastDayOf = (family: PatternFamily): string | undefined => lastDay(family, historyLog.list, counter());

export const weeksOf = (family: PatternFamily, date: string, weeks: number): PatternWeek[] =>
  weeklyPattern(family, date, weeks, historyLog.list, counter());

const seconds = $derived.by(() => {
  const lib = library.byId;
  return cached((w: Workout) => workoutSec(linkExercises(w, library.exercises), lib));
});

const rpe = $derived(rpeGuess(historyLog.list));
const easy = $derived.by(() => {
  const lib = library.byId;
  const guess = easyRpeGuess(historyLog.list);
  return cached((w: Workout) =>
    easySecs(linkExercises(w, library.exercises), lib).map(({ module, sec }) => ({ ms: sec * 1000, rpe: guess(w, module) })),
  );
});
const sources = $derived.by(
  (): LoadSources => ({ plans: plans.list, history: historyLog.list, seconds, rpe, easy, today: currentDay.iso }),
);

export const volumeSources = (): VolumeSources => ({ ...sources, goals: aims });
/** Umfang und Belastung über `weeks` Wochen bis zur Woche von `date` (E-208). */
export const volumeOf = (date: string, weeks: number): Volume => volume(date, weeks, volumeSources());

/** Gemachtes und Geplantes einer Woche je Zeile der Wochenziele (E-326), gezählt wie in der Woche (P-16). */
export function sharesOf(week: string): ReadonlyMap<GoalKey, Share> {
  const { done, planned } = volumeOf(week, 1);
  return new Map<GoalKey, Share>([
    ['units', { done: done.units, planned: planned.units }],
    ['minutes', { done: done.minutes, planned: planned.minutes }],
    ...progressOf(week, 1).map((p) => [p.family, p] as const),
  ]);
}

export const volumesOf = (date: string, weeks: number): WeekVolume[] => weeklyVolume(date, weeks, sources);

/** Eigener Schnitt je Woche, geschätzte und gemachte Belastung eines Tages, eines Workouts und der Nachbartage (E-214). */
export const averageOf = (date: string, measure: VolumeMeasure): Average | undefined =>
  weekAverage(date, measure, historyLog.list, currentDay.iso);
export const dayLoadOf = (date: string): DayLoad => dayLoad(date, sources);
export const expectedLoadOf = (w: Workout): number | undefined => expectedLoad(w, sources);
export const neighboursOf = (date: string): Neighbour[] => neighbours(date, counter(), sources);
