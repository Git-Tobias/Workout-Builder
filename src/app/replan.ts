import type { PlannedWorkout } from '../core/workout/plan';
import { CAL, planDay } from '../i18n/de';
import { plans } from './plans.svelte';
import { undo } from './undo.svelte';

/** Legt ein geplantes Workout samt Anpassungen auf einen anderen Tag, mit „Rückgängig“ (E-237, E-313). */
export async function replan(p: PlannedWorkout, day: string): Promise<void> {
  await plans.move(p, day);
  undo.offer(CAL.movedTo(planDay(day)), () => plans.move(p, p.date));
}
