// Ein Workout so, wie der Timer es bekommt und der Verlauf es behält.
import type { Exercise } from '../core/library/exercise';
import { splitSides, withHoldPrep } from '../core/timer/dose';
import type { Workout } from '../core/timer/model';
import { withInsertSec } from '../core/workout/balance';
import { type StoredWorkout, toWorkout } from '../core/workout/schema';
import { shortTitle } from '../i18n/de';

/**
 * „Nacheinander“ wird zu zwei Zeilen Links/Rechts (E-128), Module ohne Titel heißen wie ihr Timer. Eigene Workouts kommen als
 * StoredWorkout; toWorkout lässt Status und Zeitstempel weg. `lib` sagt, wie lange ein Einschub etwa dauert (E-264).
 */
export function prepared(w: Workout, holdPrepSec: number, lib: ReadonlyMap<string, Exercise>): Workout {
  const plain = 'status' in w ? toWorkout(w as StoredWorkout) : w;
  const titled = { ...plain, modules: plain.modules.map((m) => (m.title ? m : { ...m, title: shortTitle(m.format) })) };
  return splitSides(withInsertSec(withHoldPrep(titled, holdPrepSec), lib));
}
