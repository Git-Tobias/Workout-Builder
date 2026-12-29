// Was Listen, Kalender und Vorschläge aus Workouts und Trainings rechnen: überall gleich (P-29, B-131) und je Stück nur einmal,
// solange Bibliothek, Körpergewicht und Pausenanteil bleiben, denn mehrere Seiten zeigen dieselben (E-256).

import { cached } from '../core/cached';
import { type RegionCounter, regionCounter } from '../core/calendar/body';
import { type SetCounter, setCounter } from '../core/calendar/sets';
import { type PatternCounter, patternCounter } from '../core/calendar/week';
import type { Workout } from '../core/timer/model';
import { describeWorkout, hasWords, historyWords, type LibraryWorkout, type SourcedWorkout } from '../core/workout/find';
import type { HistoryEntry } from '../core/workout/history';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';

const describe = $derived.by(() => {
  const [exercises, bw, lib] = [library.exercises, equipment.bodyweight?.kg, library.byId];
  return cached((w: Workout) => describeWorkout(w, exercises, bw, lib));
});
/** Workouts mit Dauer, Mustern, Suchwörtern und allem, wonach sich filtern lässt. */
export const described = (list: readonly SourcedWorkout[]): LibraryWorkout[] => list.map((x) => ({ ...describe(x.workout), ...x }));

const words = $derived.by(() => {
  const lib = library.byId;
  return cached((e: HistoryEntry) => historyWords(e, lib));
});
/** Gemachte Workouts, in denen jedes Suchwort vorkommt (E-302); ohne Suchwort alle. */
export const searchHistory = (list: readonly HistoryEntry[], search: readonly string[]): readonly HistoryEntry[] =>
  search.length ? list.filter((e) => hasWords(words(e), search)) : list;

const patterns = $derived(patternCounter(library.exercises, library.byId));
/** Muster, Mengen und Arbeitszeit je Workout und Training. */
export const counter = (): PatternCounter => patterns;

const regions = $derived(regionCounter(patterns, library.exercises, library.byId));
/** Arbeitszeit je Körperregion und Training (E-291). */
export const regionsIn = (): RegionCounter => regions;

const sets = $derived(setCounter(library.exercises, library.byId));
/** Sätze mit Gewicht je Bereich und Training (E-321). */
export const setsIn = (): SetCounter => sets;
