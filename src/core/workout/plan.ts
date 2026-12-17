// Geplante Workouts (Doku 15 „Planen und Starten“, E-061, E-142): Beim Planen entsteht eine Kopie der Vorlage
// für einen Tag. Spätere Änderungen an der Vorlage ändern den Plan nicht, und Verlauf und Ergebnis bleiben
// vergleichbar. Das Workout behält die Kennung der Vorlage, damit „wie oft, zuletzt“ beide zusammenzählt.
import * as z from 'zod/mini';
import { type Parsed, parseWith } from '../parse';
import type { Workout } from '../timer/model';
import { WorkoutSchema } from './schema';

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

/** Kopie für einen Tag; Status und Zeitstempel eines eigenen Workouts gehören nicht in den Plan. */
export function planWorkout(source: Workout, date: string, planId: string, now: number): PlannedWorkout {
  const { id: wid, name, description, modules } = source;
  return { id: planId, date, workout: { id: wid, name, ...(description ? { description } : {}), modules }, createdAt: now, v: 1 };
}
