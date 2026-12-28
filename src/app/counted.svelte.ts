// Was Listen, Kalender und Vorschläge aus Workouts und Trainings rechnen: überall gleich (P-29, B-131) und je Stück nur einmal,
// solange Bibliothek, Körpergewicht und Pausenanteil bleiben, denn mehrere Seiten zeigen dieselben (E-256).

import { cached } from '../core/cached';
import { type RegionCounter, regionCounter } from '../core/calendar/body';
import { type PatternCounter, patternCounter } from '../core/calendar/week';
import type { Workout } from '../core/timer/model';
import { describeWorkout, type LibraryWorkout, type SourcedWorkout } from '../core/workout/find';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';

const describe = $derived.by(() => {
  const [exercises, bw, lib] = [library.exercises, equipment.bodyweight?.kg, library.byId];
  return cached((w: Workout) => describeWorkout(w, exercises, bw, lib));
});
/** Workouts mit Dauer, Mustern, Suchwörtern und allem, wonach sich filtern lässt. */
export const described = (list: readonly SourcedWorkout[]): LibraryWorkout[] => list.map((x) => ({ ...describe(x.workout), ...x }));

const patterns = $derived(patternCounter(library.exercises, library.byId));
/** Muster, Mengen und Arbeitszeit je Workout und Training. */
export const counter = (): PatternCounter => patterns;

const regions = $derived(regionCounter(patterns, library.exercises, library.byId));
/** Arbeitszeit je Körperregion und Training (E-291). */
export const regionsIn = (): RegionCounter => regions;
