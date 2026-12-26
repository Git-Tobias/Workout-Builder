<script lang="ts">
import type { PlannedWorkout } from '../core/workout/plan';
import { CAL, ED, failure, planDay } from '../i18n/de';
import DayPicker from './DayPicker.svelte';
import { plans } from './plans.svelte';
import Sheet from './ui/Sheet.svelte';
import { undo } from './undo.svelte';

// Umplanen (E-237): die Woche als Blatt über Briefing oder Planen. Ein Tipp auf einen Tag legt das Workout dorthin.
interface Props {
  plan: PlannedWorkout;
  onclose: () => void;
  /** Aus dem Plan genommen; das Briefing gibt es dann nicht mehr. */
  onremoved?: () => void;
}
let { plan, onclose, onremoved = onclose }: Props = $props();

let error = $state('');

/** Scheitert es, steht der Grund im offenen Blatt (P-19). */
async function attempt(act: () => Promise<void>) {
  error = '';
  try {
    await act();
  } catch (e) {
    error = failure(CAL.saveError, e);
  }
}

function move(day: string) {
  const p = plan;
  return attempt(async () => {
    await plans.move(p, day);
    onclose();
    undo.offer(CAL.movedTo(planDay(day)), () => plans.move(p, p.date));
  });
}

function remove() {
  const p = plan;
  return attempt(async () => {
    await plans.remove(p.id);
    onremoved();
    undo.offer(CAL.removed(p.workout.name), () => plans.restore(p));
  });
}
</script>

<Sheet title={plan.workout.name || ED.untitled} {onclose}>
  <DayPicker from={plan.date} onpick={move} />
  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="pill outline danger" onclick={remove}>{CAL.remove}</button>
</Sheet>
