// Suche und Filter der Bibliothek, solange man in ihr ist (E-276): Workouts und Übungen teilen sich Muster und „No Equipment“,
// alles Übrige merkt sich jede Hälfte für sich. Den Ort teilen sie über `equipment`, er gilt für die ganze App (E-151).
import { type ExerciseFilter, NO_FILTER } from '../core/library/filter';
import { type TagFilter, toggled, toggleEquip, withShared } from '../core/library/tags';
import { NO_WORKOUT_FILTER, type WorkoutFilter } from '../core/workout/find';

/** Suche und Filter einer Liste, die länger leben als die Liste selbst. */
export interface Kept<F> {
  value: F;
}

export function keep<F>(start: F): Kept<F> {
  let value = $state.raw(start);
  return {
    get value() {
      return value;
    },
    set value(next) {
      value = next;
    },
  };
}

/** Was sich hier ändert und beide Hälften betrifft, gilt gleich auch in `other`; `toggle` ist die Regel, nach der man dort Equipment antippt. */
const linked = <F extends TagFilter, G extends TagFilter>(own: Kept<F>, other: Kept<G>, toggle: typeof toggleEquip): Kept<F> => ({
  get value() {
    return own.value;
  },
  set value(next) {
    own.value = next;
    other.value = withShared(other.value, next, toggle);
  },
});

const exercises = keep<ExerciseFilter>(NO_FILTER);
const workouts = keep<WorkoutFilter>(NO_WORKOUT_FILTER);

export const libraryFilter = {
  exercises: linked(exercises, workouts, toggleEquip),
  workouts: linked(workouts, exercises, toggled),
  clear(): void {
    exercises.value = NO_FILTER;
    workouts.value = NO_WORKOUT_FILTER;
  },
};

/** Die Suche einer Liste für den festen Kopf darüber (E-347): dasselbe Wort wie im Feld der Liste. */
export const searchOf = <F extends { readonly query: string }>(label: string, kept: Kept<F>) => ({
  label,
  value: kept.value.query,
  oninput: (query: string) => {
    kept.value = { ...kept.value, query };
  },
});
