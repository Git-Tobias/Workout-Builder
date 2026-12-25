<script lang="ts">
import { addDays, weekdayIndex } from '../core/calendar/dates';
import type { Workout } from '../core/timer/model';
import { BR, CAL, ED, EX, FIT } from '../i18n/de';
import { adjustWorkout } from './adjust';
import DayButtons from './DayButtons.svelte';
import { plans } from './plans.svelte';
import { currentDay } from './today.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import Sheet from './ui/Sheet.svelte';
import { undo } from './undo.svelte';
import { workouts as own } from './workouts.svelte';

// Lange auf ein Workout drücken (E-228): einplanen, anpassen oder löschen, ohne es zu öffnen. Nur eine Abkürzung.
interface Props {
  w: Workout;
  /** Entwürfe lassen sich nicht planen. */
  draft: boolean;
  onclose: () => void;
}
let { w, draft, onclose }: Props = $props();

let asking = $state(false);
let error = $state('');
const days = $derived([0, 1, 2, 3, 4, 5, 6].map((n) => addDays(currentDay.iso, n)));

/** Scheitert es, steht der Grund im offenen Blatt (P-19). */
async function attempt(message: string, act: () => Promise<void>) {
  error = '';
  try {
    await act();
  } catch (e) {
    error = `${message} ${String(e)}`;
  }
}

const plan = (day: string) =>
  attempt(CAL.saveError, async () => {
    const p = await plans.add(w, day);
    onclose();
    undo.offer(CAL.plannedFor(CAL.dayHead(day, weekdayIndex(day), false)), () => plans.remove(p.id));
  });

const remove = () =>
  attempt(EX.saveError, async () => {
    await own.remove(w.id);
    onclose();
  });
</script>

<Sheet title={w.name || ED.untitled} {onclose}>
  {#if !draft}
    <h3>{FIT.accept}</h3>
    <DayButtons {days} onpick={plan} />
  {/if}
  {#if error && !asking}<p class="error" role="alert">{error}</p>{/if}
  <button class="pill outline" onclick={() => attempt(EX.saveError, () => adjustWorkout(w))}>{BR.adjust}</button>
  {#if own.get(w.id)}
    <button class="pill outline danger" onclick={() => (asking = true)}>{ED.removeWorkout}</button>
  {/if}
</Sheet>
{#if asking}
  <ConfirmSheet
    title={ED.removeWorkout}
    text={ED.removeAsk(w.name)}
    confirmLabel={ED.removeYes}
    onconfirm={remove}
    onclose={() => (asking = false)}
    {error}
  />
{/if}

<style>
  h3 {
    margin: 0 0 -4px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
</style>
