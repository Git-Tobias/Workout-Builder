// Was die App mitbringt (E-118, E-141): Beispiele und Startbestand, einmal beim Start gelesen.
import { START_EXERCISES } from '../core/library/start-exercises';
import { SAMPLE_WORKOUTS } from '../core/timer/samples';
import { linkExercises } from '../core/workout/edit';
import type { SourcedWorkout } from '../core/workout/find';
import { startWorkouts } from '../core/workout/start-workouts';
import { exerciseEquipLabel } from '../i18n/de';

export const CATALOG: readonly SourcedWorkout[] = [
  ...SAMPLE_WORKOUTS.map((w) => ({ workout: linkExercises(w, START_EXERCISES), source: 'sample' as const })),
  ...startWorkouts(START_EXERCISES, exerciseEquipLabel).map((s) => ({ workout: s.workout, source: s.group })),
];

export const CATALOG_WORKOUTS = CATALOG.map((c) => c.workout);
