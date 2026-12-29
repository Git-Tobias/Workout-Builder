<script lang="ts">
import type { PlannedWorkout } from '../core/workout/plan';
import { CAL, ED } from '../i18n/de';
import DayPicker from './DayPicker.svelte';
import { plans } from './plans.svelte';
import { replan } from './replan';
import { Saving } from './saving.svelte';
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

const saving = new Saving();

function move(day: string) {
  const p = plan;
  return saving.once(async () => {
    await replan(p, day);
    onclose();
  }, CAL.saveError);
}

function remove() {
  const p = plan;
  return saving.once(async () => {
    await plans.remove(p.id);
    onremoved();
    undo.offer(CAL.removed(p.workout.name), () => plans.restore(p));
  }, CAL.saveError);
}
</script>

<Sheet title={plan.workout.name || ED.untitled} {onclose}>
  <DayPicker from={plan.date} onpick={move} />
  {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}
  <button class="pill outline danger" onclick={remove}>{CAL.remove}</button>
</Sheet>
