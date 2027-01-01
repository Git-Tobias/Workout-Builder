// Umfang und Belastung je Woche (E-013, E-208): Einheiten, Minuten und Gesamt-RPE × Minuten, Warm-up und Cool-down mit eigener RPE (E-280), für Geplantes geschätzt und
// gegen den eigenen Schnitt (E-214). Kurz in Woche und Planen, über mehrere Wochen im Reiter „Fortschritt“. Minuten sind Brutto, wie überall in der App (P-05).
import type { Module, Workout } from '../timer/model';
import { easyParts, grossOf, type HistoryEntry } from '../workout/history';
import type { PlannedWorkout } from '../workout/plan';
import { addDays, weekStart, weekStarts } from './dates';
import type { WeekAims } from './goals';
import { counted, countedItems, type DayItem } from './week';

const MINUTE = 60_000;

/** Teil des Workouts mit eigener RPE; ohne sie zählt dort die Gesamt-RPE. */
interface EasyPart {
  readonly ms: number;
  readonly rpe: number | undefined;
}

/** Zeit × RPE je Teil, der Rest mit der Gesamt-RPE (E-280). */
const loadFrom = (rpe: number, ms: number, easy: readonly EasyPart[]): number =>
  Math.round(easy.reduce((sum, p) => sum + ((p.rpe ?? rpe) - rpe) * p.ms, rpe * ms) / MINUTE);

/** Belastung eines Workouts nach Foster: RPE × Minuten. Ohne Gesamt-RPE unbekannt, nicht 0. */
export function loadOf(e: HistoryEntry): number | undefined {
  const { sessionRpe: rpe, easyRpe } = e.review ?? {};
  if (rpe === undefined) return undefined;
  // Die meisten Workouts haben keine eigene RPE.
  const easy = easyRpe ? easyParts(e).map(({ index, ms }) => ({ ms, rpe: easyRpe[index] })) : [];
  return loadFrom(rpe, grossOf(e), easy);
}

/** So viele Workouts mit Gesamt-RPE sagen, wie anstrengend ein neues wohl wird. */
const RECENT = 10;

/** Erwartete Gesamt-RPE (E-214): wie beim letzten Mal, sonst der Schnitt der letzten Workouts; ohne jede RPE unbekannt. */
export function rpeGuess(history: readonly HistoryEntry[]): (w: Workout) => number | undefined {
  const rated = counted(history)
    .flatMap((e) => (e.review?.sessionRpe === undefined ? [] : [{ id: e.workoutId, endedAt: e.endedAt, rpe: e.review.sessionRpe }]))
    .sort((a, b) => b.endedAt - a.endedAt);
  const recent = rated.slice(0, RECENT);
  const mean = recent.length ? recent.reduce((n, r) => n + r.rpe, 0) / recent.length : undefined;
  const last = new Map(rated.toReversed().map((r) => [r.id, r.rpe]));
  return (w) => last.get(w.id) ?? mean;
}

/** Erwartete RPE eines Warm-ups oder Cool-downs (E-280): wie beim letzten Mal dieses Moduls, sonst der Schnitt der letzten derselben Rolle. */
export function easyRpeGuess(history: readonly HistoryEntry[]): (w: Workout, m: Module) => number | undefined {
  const last = new Map<string, number>();
  const byRole = new Map<string, number[]>();
  for (const e of counted(history)
    .filter((x) => x.review?.easyRpe)
    .sort((a, b) => b.endedAt - a.endedAt))
    for (const { index, module } of easyParts(e)) {
      const rpe = e.review?.easyRpe?.[index];
      if (rpe === undefined) continue;
      const key = `${e.workoutId}|${module.id}`;
      if (!last.has(key)) last.set(key, rpe);
      const same = byRole.get(module.role) ?? [];
      if (same.length < RECENT) byRole.set(module.role, [...same, rpe]);
    }
  const means = new Map([...byRole].map(([role, all]) => [role, all.reduce((n, r) => n + r, 0) / all.length]));
  return (w, m) => last.get(`${w.id}|${m.id}`) ?? means.get(m.role);
}

/** Womit ein noch nicht gemachtes Workout geschätzt wird. */
export interface Estimate {
  /** Dauer in Sekunden. */
  readonly seconds: (w: Workout) => number;
  readonly rpe: (w: Workout) => number | undefined;
  /** Warm-up und Cool-down mit Dauer in ms und erwarteter eigener RPE (E-280). */
  readonly easy: (w: Workout) => readonly EasyPart[];
}

export function expectedLoad(w: Workout, est: Estimate): number | undefined {
  const rpe = est.rpe(w);
  return rpe === undefined ? undefined : loadFrom(rpe, est.seconds(w) * 1000, est.easy(w));
}

/** Belastung, gemacht oder geschätzt. */
export const loadOfItem = (it: DayItem, est: Estimate): number | undefined =>
  it.kind === 'done' ? loadOf(it.entry) : expectedLoad(it.workout, est);

export interface Volume {
  readonly done: { readonly units: number; readonly minutes: number };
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
  readonly goals: (week: string) => WeekAims | undefined;
}

const minutesOf = (ms: readonly number[]): number => Math.round(ms.reduce((a, b) => a + b, 0) / MINUTE);
const grossMinutes = (es: readonly HistoryEntry[]): number => minutesOf(es.map(grossOf));
const loadSum = (es: readonly HistoryEntry[]): number => es.reduce((n, e) => n + (loadOf(e) ?? 0), 0);
const unratedIn = (es: readonly HistoryEntry[]): number => es.filter((e) => loadOf(e) === undefined).length;
const plannedSum = (ws: readonly Workout[], est: Estimate) => ({
  minutes: minutesOf(ws.map((w) => est.seconds(w) * 1000)),
  load: ws.reduce((n, w) => n + (expectedLoad(w, est) ?? 0), 0),
});
const split = (items: readonly DayItem[]) => ({
  done: items.flatMap((it) => (it.kind === 'done' ? [it.entry] : [])),
  planned: items.flatMap((it) => (it.kind === 'planned' ? [it.workout] : [])),
});

export interface DayLoad {
  readonly done: number;
  readonly planned: number;
  /** Gemachte Workouts ohne Gesamt-RPE: Sie fehlen in `done` (B-315). */
  readonly unrated: number;
}

/** Belastung eines Tages, gemacht und ab heute geplant (E-214). */
export function dayLoad(date: string, src: LoadSources): DayLoad {
  const { done, planned } = split(countedItems(date, date, src.plans, src.history, src.today));
  return { done: loadSum(done), planned: plannedSum(planned, src).load, unrated: unratedIn(done) };
}

/** `weeks` Wochen bis einschließlich der Woche von `date`. */
export function volume(date: string, weeks: number, src: VolumeSources): Volume {
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  const { done, planned } = split(countedItems(from, addDays(from, 7 * weeks - 1), src.plans, src.history, src.today));
  const goals = weekStarts(date, weeks).map((week) => src.goals(week));
  const sumOf = (key: 'units' | 'minutes') => (goals.every((g) => g?.[key]) ? goals.reduce((n, g) => n + (g?.[key] ?? 0), 0) : 0);
  const [units, minutes] = [sumOf('units'), sumOf('minutes')];
  return {
    done: { units: done.length, minutes: grossMinutes(done) },
    planned: { units: planned.length, ...plannedSum(planned, src) },
    load: loadSum(done),
    unrated: unratedIn(done),
    goal: { ...(units ? { units } : {}), ...(minutes ? { minutes } : {}) },
  };
}

/** Weder gemacht noch geplant noch ein Ziel: Es gibt nichts zu zeigen. */
export const isEmpty = (v: Volume): boolean => !(v.done.units || v.planned.units || v.goal.units || v.goal.minutes);

export type VolumeMeasure = 'minutes' | 'load';

export interface WeekVolume {
  /** Montag der Woche. */
  readonly start: string;
  readonly units: number;
  readonly minutes: number;
  readonly load: number;
  /** Gemachte Workouts ohne Gesamt-RPE: Sie fehlen in der Belastung (B-327). */
  readonly unrated: number;
  /** Noch offen ab heute, Minuten und Belastung geschätzt. */
  readonly planned: Volume['planned'];
}

/** Gemachtes und Geplantes je Woche, die letzten `weeks` bis zur Woche von `date`. */
export const weeklyVolume = (date: string, weeks: number, src: LoadSources): WeekVolume[] =>
  weekStarts(date, weeks).map((start) => {
    const { done, planned } = split(countedItems(start, addDays(start, 6), src.plans, src.history, src.today));
    return {
      start,
      units: done.length,
      minutes: grossMinutes(done),
      load: loadSum(done),
      unrated: unratedIn(done),
      planned: { units: planned.length, ...plannedSum(planned, src) },
    };
  });

export interface Average {
  readonly value: number;
  /** Aus so vielen der vier Wochen; die übrigen sind unbekannt oder lagen vor dem ersten Training (B-313). */
  readonly weeks: number;
  /** Montag der ersten dieser vier Wochen. */
  readonly from: string;
}

/** Der eigene Schnitt aus so vielen Wochen, und so viele müssen mindestens bekannt sein. */
export const AVERAGE_WEEKS = 4;
const AVERAGE_MIN = 2;
const earliest = (days: readonly string[]): string => days.toSorted()[0] ?? '';

/**
 * Eigener Schnitt je Woche (E-214): die letzten vier abgeschlossenen Wochen vor der Woche von `date`. Wochen ohne Training zählen als
 * 0, aber erst ab dem ersten Workout; Wochen mit unbekannter Belastung bleiben draußen.
 */
export function weekAverage(date: string, measure: VolumeMeasure, all: readonly HistoryEntry[], today: string): Average | undefined {
  const history = counted(all);
  const end = earliest([weekStart(date), weekStart(today)]);
  const first = weekStart(earliest([end, ...history.map((e) => e.date)]));
  const from = addDays(end, -7 * AVERAGE_WEEKS);
  const known = weekStarts(addDays(end, -7), AVERAGE_WEEKS)
    .filter((start) => start >= first)
    .map((start) => history.filter((e) => weekStart(e.date) === start))
    .filter((es) => measure === 'minutes' || es.every((e) => loadOf(e) !== undefined));
  if (known.length < AVERAGE_MIN) return undefined;
  const sum = known.reduce((n, es) => n + (measure === 'load' ? loadSum(es) : grossMinutes(es)), 0);
  return { value: Math.round(sum / known.length), weeks: known.length, from };
}
