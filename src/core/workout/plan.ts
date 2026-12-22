// Geplante Workouts (Doku 15 „Planen und Starten“, E-061, E-142): Beim Planen entsteht eine Kopie der Vorlage
// für einen Tag. Spätere Änderungen an der Vorlage ändern den Plan nicht, und Verlauf und Ergebnis bleiben
// vergleichbar. Das Workout behält die Kennung der Vorlage, damit „wie oft, zuletzt“ beide zusammenzählt.
import * as z from 'zod/mini';
import { type Parsed, parseWith } from '../parse';
import type { Workout } from '../timer/model';
import { type StoredWorkout, WorkoutSchema } from './schema';

const id = z.string().check(z.minLength(1), z.maxLength(64));

export const PlannedWorkoutSchema = z.object({
  id,
  /** Tag „JJJJ-MM-TT“. */
  date: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
  workout: WorkoutSchema,
  createdAt: z.number().check(z.gte(0)),
  v: z.literal(1),
});

export interface PlannedWorkout {
  readonly id: string;
  readonly date: string;
  readonly workout: Workout;
  readonly createdAt: number;
  readonly v: 1;
}

export const parsePlannedWorkout = (x: unknown): Parsed<PlannedWorkout> => parseWith(PlannedWorkoutSchema, x);

/** Nur das Workout selbst; Status und Zeitstempel eines eigenen Workouts gehören nicht in den Plan. */
const plain = ({ id: wid, name, description, modules, place }: Workout): Workout => ({
  id: wid,
  name,
  ...(description ? { description } : {}),
  modules,
  ...(place ? { place } : {}),
});

/** Kopie für einen Tag, samt Ort (B-101). */
export function planWorkout(source: Workout, date: string, planId: string, now: number): PlannedWorkout {
  return { id: planId, date, workout: plain(source), createdAt: now, v: 1 };
}

/** Plan mit geändertem Workout, nur für seinen Tag (E-183); die Kennung des Originals bleibt. */
export const adaptPlan = (p: PlannedWorkout, w: Workout): PlannedWorkout => ({ ...p, workout: { ...plain(w), id: p.workout.id } });

/** Gleiche Schlüssel in gleicher Reihenfolge, damit der Vergleich nur den Inhalt sieht. */
const ordered = (_: string, v: unknown) =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v;

/** Gleicher Inhalt, egal ob eigenes Workout oder Plan. */
export const sameWorkout = (a: Workout, b: Workout): boolean => JSON.stringify(plain(a), ordered) === JSON.stringify(plain(b), ordered);

/** „Ins Original übernehmen“ (E-183): das Original bekommt den Inhalt des Plans, Kennung und Status bleiben. */
export const takeOver = (original: StoredWorkout, w: Workout, now: number): StoredWorkout => ({
  ...plain(w),
  id: original.id,
  status: original.status,
  updatedAt: now,
  v: 1,
});
