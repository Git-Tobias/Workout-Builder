// Umfang und Belastung je Woche (E-013, E-208): Einheiten, Minuten und Gesamt-RPE × Minuten. Kurz in Woche und Planen,
// über mehrere Wochen im Reiter „Fortschritt“. Minuten sind Brutto, wie überall in der App (P-05).
import type { Workout } from '../timer/model';
import type { HistoryEntry } from '../workout/history';
import type { PlannedWorkout } from '../workout/plan';
import { addDays, weekStart } from './dates';
import type { WeekGoals } from './goals';
import { countedItems } from './week';

const MINUTE = 60_000;

/** Belastung eines Workouts nach Foster: Gesamt-RPE × Minuten. Ohne Gesamt-RPE unbekannt, nicht 0. */
export function loadOf(e: Pick<HistoryEntry, 'grossMs' | 'review'>): number | undefined {
  const rpe = e.review?.sessionRpe;
  return rpe === undefined ? undefined : Math.round((rpe * e.grossMs) / MINUTE);
}

export interface Volume {
  readonly done: { readonly units: number; readonly minutes: number };
  /** Noch offen ab heute; die Minuten sind geschätzt. */
  readonly planned: { readonly units: number; readonly minutes: number };
  readonly load: number;
  /** Gemachte Workouts ohne Gesamt-RPE: Sie fehlen in der Belastung. */
  readonly unrated: number;
  /** Summe der Wochenziele, je nur wenn jede Woche eines hat. */
  readonly goal: { readonly units?: number; readonly minutes?: number };
}

export interface VolumeSources {
  readonly plans: readonly PlannedWorkout[];
  readonly history: readonly HistoryEntry[];
  /** Geschätzte Dauer eines geplanten Workouts in Sekunden. */
  readonly seconds: (w: Workout) => number;
  readonly goals: (week: string) => WeekGoals | undefined;
  readonly today: string;
}

const minutesOf = (ms: readonly number[]): number => Math.round(ms.reduce((a, b) => a + b, 0) / MINUTE);
const loadSum = (es: readonly HistoryEntry[]): number => es.reduce((n, e) => n + (loadOf(e) ?? 0), 0);

/** `weeks` Wochen bis einschließlich der Woche von `date`. */
export function volume(date: string, weeks: number, src: VolumeSources): Volume {
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  const items = countedItems(from, addDays(from, 7 * weeks - 1), src.plans, src.history, src.today);
  const done = items.flatMap((it) => (it.kind === 'done' ? [it.entry] : []));
  const planned = items.flatMap((it) => (it.kind === 'planned' ? [it.workout] : []));
  const goals = Array.from({ length: weeks }, (_, i) => src.goals(addDays(from, 7 * i)));
  const sumOf = (key: 'units' | 'minutes') => (goals.every((g) => g?.[key]) ? goals.reduce((n, g) => n + (g?.[key] ?? 0), 0) : 0);
  const [units, minutes] = [sumOf('units'), sumOf('minutes')];
  return {
    done: { units: done.length, minutes: minutesOf(done.map((e) => e.grossMs)) },
    planned: { units: planned.length, minutes: minutesOf(planned.map((w) => src.seconds(w) * 1000)) },
    load: loadSum(done),
    unrated: done.filter((e) => loadOf(e) === undefined).length,
    goal: { ...(units ? { units } : {}), ...(minutes ? { minutes } : {}) },
  };
}

/** Weder gemacht noch geplant noch ein Ziel: Es gibt nichts zu zeigen. */
export const isEmpty = (v: Volume): boolean => !(v.done.units || v.planned.units || v.goal.units || v.goal.minutes);

export interface WeekVolume {
  /** Montag der Woche. */
  readonly start: string;
  readonly minutes: number;
  readonly load: number;
}

/** Gemachtes je Woche, die letzten `weeks` bis zur Woche von `date`. */
export function weeklyVolume(date: string, weeks: number, history: readonly HistoryEntry[]): WeekVolume[] {
  const from = addDays(weekStart(date), -7 * (weeks - 1));
  const byWeek = new Map(Array.from({ length: weeks }, (_, i) => [addDays(from, 7 * i), [] as HistoryEntry[]]));
  for (const h of history) byWeek.get(weekStart(h.date))?.push(h);
  return [...byWeek].map(([start, es]) => ({ start, minutes: minutesOf(es.map((e) => e.grossMs)), load: loadSum(es) }));
}
