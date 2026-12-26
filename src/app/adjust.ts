import type { Workout } from '../core/timer/model';
import { linkExercises } from '../core/workout/edit';
import { ED } from '../i18n/de';
import { library } from './library.svelte';
import { type Route, router } from './router.svelte';
import { workouts } from './workouts.svelte';

/** „Workout kopieren“ (E-252): legt die Kopie an und nennt ihren Editor. Sie bleibt, auch wenn man nichts ändert. */
export async function copyWorkout(w: Workout): Promise<Route> {
  const { id } = await workouts.copy(w, ED.copyName(w.name));
  return { tab: 'bibliothek', view: 'bauen', id };
}

/** „Anpassen“: ein eigenes Workout öffnet der Editor direkt, von einem Beispiel eine Kopie (E-190, P-20). */
export async function adjustWorkout(w: Workout): Promise<void> {
  const own = workouts.get(w.id);
  const { id } = own ?? (await workouts.copy(linkExercises(w, library.exercises), ED.copyName(w.name)));
  router.go({ tab: 'bibliothek', view: 'bauen', id }, own ? undefined : 'copy');
}
