// Workout-Bibliothek (Doku 15 „Workout-Bibliothek“, E-064, E-141): eigene Workouts, Beispiele und der
// Startbestand in einer Liste, mit Suche und Filtern. Rein, damit es ohne Browser testbar ist.
import { feasibleAt, type Gaps, gapsAt, type Location, type Need } from '../equipment/location';
import type { BodyFocus, Exercise, PatternFamily } from '../library/exercise';
import { norm } from '../library/filter';
import { allTags, type EquipTag, equipTagOf, fitsFocus, mainFocusOf, NO_TAGS, type TagFilter } from '../library/tags';
import type { Workout } from '../timer/model';
import { workoutFamilies, workoutSec } from './balance';
import { entryNeeds, linkExercises } from './edit';
import { START_GROUPS } from './start-workouts';

/** Herkunft, zugleich die Abschnitte der Liste in dieser Reihenfolge. */
export const WORKOUT_SOURCES = ['own', 'sample', ...START_GROUPS] as const;
export type WorkoutSource = (typeof WORKOUT_SOURCES)[number];

/** Ein Workout mit seiner Herkunft, so wie die Liste es bekommt. */
export interface SourcedWorkout {
  readonly workout: Workout;
  readonly source: WorkoutSource;
}

export interface LibraryWorkout {
  readonly workout: Workout;
  readonly source: WorkoutSource;
  readonly sec: number;
  /** Muster nach Menge sortiert, das häufigste zuerst. */
  readonly families: readonly PatternFamily[];
  /** Hauptfokus und Equipment seiner Übungen (E-169, E-193). */
  readonly focus: readonly BodyFocus[];
  readonly equip: readonly EquipTag[];
  /** Kleingeschriebene Namen von Workout und Übungen für die Suche. */
  readonly words: readonly string[];
  /** Übungen mit Equipment: Art und Wahl je Ort (Ort-Chip, E-151, E-154). */
  readonly needs: readonly Need[];
}

/** Tags: ALLE gewählten müssen in Übungen des Workouts vorkommen (z. B. Hinge + Push, E-058, E-169); Full zählt als Upper + Lower (E-195). */
export interface WorkoutFilter extends TagFilter {
  readonly query: string;
  /** Nur eine Herkunft; fehlt = alle. */
  readonly source?: WorkoutSource | undefined;
  /** Nur am Ort machbare Workouts (E-151); fehlt = alle Orte. */
  readonly place?: Location | undefined;
}

export const NO_WORKOUT_FILTER: WorkoutFilter = { query: '', ...NO_TAGS };

/** Dauer und Muster wie im Briefing, mit dem Tempo aus den Steckbriefen; einmal je Liste gerechnet. */
export function describeWorkouts(list: readonly SourcedWorkout[], exercises: readonly Exercise[]): LibraryWorkout[] {
  const lib = new Map(exercises.map((e) => [e.id, e]));
  return list.map(({ workout, source }) => {
    const linked = linkExercises(workout, exercises);
    const used = linked.modules.flatMap((m) => m.entries.flatMap((e) => lib.get(e.exerciseId ?? '') ?? []));
    const names = [workout.name, ...linked.modules.flatMap((m) => [m.title ?? '', ...m.entries.map((e) => e.name)])];
    return {
      workout,
      source,
      sec: workoutSec(linked, lib),
      families: workoutFamilies(linked, lib),
      focus: [...new Set(used.flatMap((e) => mainFocusOf(e) ?? []))],
      equip: [...new Set(used.map(equipTagOf))],
      words: names.map(norm).filter(Boolean),
      needs: entryNeeds(linked, lib),
    };
  });
}

/** Alle Workouts mit dieser Übung, Reihenfolge bleibt (Steckbrief „In Workouts“, E-182). */
export function workoutsWith(list: readonly SourcedWorkout[], exercises: readonly Exercise[], exerciseId: string): SourcedWorkout[] {
  return list.filter((x) => linkExercises(x.workout, exercises).modules.some((m) => m.entries.some((e) => e.exerciseId === exerciseId)));
}

/** Jedes Suchwort muss im Namen, einem Modultitel oder einer Übung stehen: „fran thruster“, „pullup“. */
export function matchesWorkout(w: LibraryWorkout, f: WorkoutFilter): boolean {
  if (f.source && w.source !== f.source) return false;
  if (!allTags(f.families, w.families) || !fitsFocus(f.focus, w.focus) || !allTags(f.equip, w.equip)) return false;
  if (f.place && !feasibleAt(w.needs, f.place)) return false;
  const parts = f.query.split(/\s+/).map(norm).filter(Boolean);
  return parts.every((p) => w.words.some((word) => word.includes(p)));
}

/**
 * Mit Ort-Chip (E-063, E-166): Treffer ohne Ort gefiltert, dann geteilt in machbare und nicht machbare mit Grund; die
 * Reihenfolge bleibt in beiden Teilen.
 */
export function splitAtPlace(
  list: readonly LibraryWorkout[],
  loc: Location,
): { ok: LibraryWorkout[]; not: { item: LibraryWorkout; gaps: Gaps }[] } {
  const ok: LibraryWorkout[] = [];
  const not: { item: LibraryWorkout; gaps: Gaps }[] = [];
  for (const item of list) {
    const gaps = gapsAt(item.needs, loc);
    if (gaps.missing.length || gaps.rules.length) not.push({ item, gaps });
    else ok.push(item);
  }
  return { ok, not };
}

/** Reihenfolge bleibt (eigene zuerst, dann Beispiele und Startbestand), damit die Liste nicht springt. */
export function filterWorkouts(all: readonly LibraryWorkout[], f: WorkoutFilter): LibraryWorkout[] {
  return all.filter((w) => matchesWorkout(w, f));
}
