// Umfang und Belastung je Woche (E-013, E-208): Einheiten, Minuten und Gesamt-RPE × Minuten, für Geplantes geschätzt und
// gegen den eigenen Schnitt (E-214). Kurz in Woche und Planen, über mehrere Wochen im Reiter „Fortschritt“. Minuten sind Brutto, wie überall in der App (P-05).
import type { Workout } from '../timer/model';
import type { HistoryEntry } from '../workout/history';
import type { PlannedWorkout } from '../workout/plan';
import { addDays, weekStart } from './dates';
import type { WeekGoals } from './goals';
import { countedItems, type DayItem } from './week';

const MINUTE = 60_000;

/** Belastung eines Workouts nach Foster: Gesamt-RPE × Minuten. Ohne Gesamt-RPE unbekannt, nicht 0. */
export function loadOf(e: Pick<HistoryEntry, 'grossMs' | 'review'>): number | undefined {
  const rpe = e.review?.sessionRpe;
  return rpe === undefined ? undefined : Math.round((rpe * e.grossMs) / MINUTE);
}

/** So viele Workouts mit Gesamt-RPE sagen, wie anstrengend ein neues wohl wird. */
const RECENT = 10;

/** Erwartete Gesamt-RPE (E-214): wie beim letzten Mal, sonst der Schnitt der letzten Workouts; ohne jede RPE unbekannt. */
export function rpeGuess(history: readonly HistoryEntry[]): (w: Workout) => number | undefined {
  const rated = history
    .flatMap((e) => (e.review?.sessionRpe === undefined ? [] : [{ id: e.workoutId, endedAt: e.endedAt, rpe: e.review.sessionRpe }]))
    .sort((a, b) => b.endedAt - a.endedAt);
  const recent = rated.slice(0, RECENT);
  const mean = recent.length ? recent.reduce((n, r) => n + r.rpe, 0) / recent.length : undefined;
  const last = new Map(rated.toReversed().map((r) => [r.id, r.rpe]));
  return (w) => last.get(w.id) ?? mean;
}

/** Womit ein noch nicht gemachtes Workout geschätzt wird. */
export interface Estimate {
  /** Dauer in Sekunden. */
  readonly seconds: (w: Workout) => number;
  readonly rpe: (w: Workout) => number | undefined;
}

export function expectedLoad(w: Workout, est: Estimate): number | undefined {
  const rpe = est.rpe(w);
  return rpe === undefined ? undefined : Math.round((rpe * est.seconds(w)) / 60);
}

/** Belastung, gemacht oder geschätzt. */
export const loadOfItem = (it: DayItem, est: Estimate): number | undefined =>
  it.kind === 'done' ? loadOf(it.entry) : expectedLoad(it.workout, est);

export interface Volume {
  readonly done: { readonly units: number; readonly minutes: number };
  /** Freies Training (E-215): zählt zur Belastung, aber nicht für die Wochenziele, denn die gelten den Workouts. */
  readonly free: { readonly units: number; readonly minutes: number };
  /** Noch offen ab heute, Minuten und Belastung geschätzt; 0 Belastung = nichts, woraus sich schätzen lässt. */
  readonly planned: { readonly units: number; readonly minutes: number; readonly load: number };
  readonly load: number;
  /** Gemachte Workouts ohne Gesamt-RPE: Sie fehlen in der Belastung. */
  readonly unrated: number;
  /** Summe der Wochenziele, je nur wenn jede Woche eines hat. */
  readonly goal: { readonly units?: number; readonly minutes?: number };
}

export interface LoadSources extends Estimate {
  readonly plans: readonly PlannedWorkout[];
  readonly history: readonly HistoryEntry[];
  readonly today: string;
}
export interface VolumeSources extends LoadSources {
  readonly goals: (week: string) => WeekGoals | undefined;
}

const minutesOf = (ms: readonly number[]): number => Math.round(ms.reduce((a, b) => a + b, 0) / MINUTE);
const isFree = (e: HistoryEntry): boolean => e.patterns !== undefined;
const workoutMinutes = (es: readonly HistoryEntry[]): number => minutesOf(es.filter((e) => !isFree(e)).map((e) => e.grossMs));
const loadSum = (es: readonly HistoryEntry[]): number => es.reduce((n, e) => n + (loadOf(e) ?? 0), 0);
const plannedSum = (ws: readonly Workout[], est: Estimate) => ({
  minutes: minutesOf(ws.map((w) => est.seconds(w) * 1000)),
  load: ws.reduce((n, w) => n + (expectedLoad(w, est) ?? 0), 0),
});
const split = (items: readonly DayItem[]) => ({
  done: items.flatMap((it) => (it.kind === 'done' ? [it.entry] : [])),
  planned: items.flatMap((it) => (it.kind === 'planned' ? [it.workout] : [])),
});

/** Belastung eines Tages, gemacht und ab heute geplant (E-214). */
export function dayLoad(date: string, src: LoadSources): { readonly done: number; readonly planned: number } {
  const { done, planned } = split(countedItems(date, date, src.plans, src.history, src.today));
  return { done: loadSum(done), planned: plannedSum(planned, src).load };
}

/** `weeks` Wochen bis einschließlich der Woche von `date`. */
export function volume(date: string, weeks: number, src: VolumeSources): Volume {
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  const { done, planned } = split(countedItems(from, addDays(from, 7 * weeks - 1), src.plans, src.history, src.today));
  const free = done.filter(isFree);
  const goals = Array.from({ length: weeks }, (_, i) => src.goals(addDays(from, 7 * i)));
  const sumOf = (key: 'units' | 'minutes') => (goals.every((g) => g?.[key]) ? goals.reduce((n, g) => n + (g?.[key] ?? 0), 0) : 0);
  const [units, minutes] = [sumOf('units'), sumOf('minutes')];
  return {
    done: { units: done.length - free.length, minutes: workoutMinutes(done) },
    free: { units: free.length, minutes: minutesOf(free.map((e) => e.grossMs)) },
    planned: { units: planned.length, ...plannedSum(planned, src) },
    load: loadSum(done),
    unrated: done.filter((e) => loadOf(e) === undefined).length,
    goal: { ...(units ? { units } : {}), ...(minutes ? { minutes } : {}) },
  };
}

/** Weder gemacht noch geplant noch ein Ziel: Es gibt nichts zu zeigen. */
export const isEmpty = (v: Volume): boolean => !(v.done.units || v.free.units || v.planned.units || v.goal.units || v.goal.minutes);

export type VolumeMeasure = 'minutes' | 'load';

export interface WeekVolume {
  /** Montag der Woche. */
  readonly start: string;
  readonly minutes: number;
  readonly load: number;
  /** Noch offen ab heute, geschätzt. */
  readonly planned: { readonly minutes: number; readonly load: number };
}

/** Gemachtes und Geplantes je Woche, die letzten `weeks` bis zur Woche von `date`. */
export function weeklyVolume(date: string, weeks: number, src: LoadSources): WeekVolume[] {
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(from, 7 * i);
    const { done, planned } = split(countedItems(start, addDays(start, 6), src.plans, src.history, src.today));
    return { start, minutes: workoutMinutes(done), load: loadSum(done), planned: plannedSum(planned, src) };
  });
}

/** Der eigene Schnitt aus so vielen Wochen, und so viele müssen mindestens bekannt sein. */
const AVERAGE_WEEKS = 4;
const AVERAGE_MIN = 2;
const earliest = (days: readonly string[]): string => days.toSorted()[0] ?? '';

/**
 * Eigener Schnitt je Woche (E-214): die letzten vier abgeschlossenen Wochen vor der Woche von `date`. Wochen ohne Training zählen als
 * 0, aber erst ab dem ersten Workout; Wochen mit unbekannter Belastung bleiben draußen.
 */
export function weekAverage(date: string, measure: VolumeMeasure, history: readonly HistoryEntry[], today: string): number | undefined {
  const end = earliest([weekStart(date), weekStart(today)]);
  const first = weekStart(earliest([end, ...history.map((e) => e.date)]));
  const known = Array.from({ length: AVERAGE_WEEKS }, (_, i) => addDays(end, -7 * (i + 1)))
    .filter((start) => start >= first)
    .map((start) => history.filter((e) => weekStart(e.date) === start))
    .filter((es) => measure === 'minutes' || es.every((e) => loadOf(e) !== undefined));
  if (known.length < AVERAGE_MIN) return undefined;
  const sum = known.reduce((n, es) => n + (measure === 'load' ? loadSum(es) : workoutMinutes(es)), 0);
  return Math.round(sum / known.length);
}
