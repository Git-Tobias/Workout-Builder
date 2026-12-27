<script lang="ts">
import type { Workout } from '../core/timer/model';
import { BR, CAL, COLL, ED, EX, FIT, failure, planDay } from '../i18n/de';
import { adjustWorkout, copyWorkout } from './adjust';
import CollectionSheet from './CollectionSheet.svelte';
import DayPicker from './DayPicker.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import Sheet from './ui/Sheet.svelte';
import { undo } from './undo.svelte';
import { workouts as own } from './workouts.svelte';

// Lange auf ein Workout drücken (E-228): einplanen, anpassen, einer Sammlung zuordnen, kopieren oder löschen, ohne es zu öffnen. Nur eine Abkürzung.
interface Props {
  w: Workout;
  /** Entwürfe lassen sich nicht planen. */
  draft: boolean;
  onclose: () => void;
}
let { w, draft, onclose }: Props = $props();

let asking = $state(false);
/** Das Blatt „Sammlungen“ tritt an die Stelle des Menüs: „Fertig“ und Zurück führen gleich in die Liste. */
let sorting = $state(false);
let error = $state('');

/** Scheitert es, steht der Grund im offenen Blatt (P-19). */
async function attempt(message: string, act: () => Promise<void>) {
  error = '';
  try {
    await act();
  } catch (e) {
    error = failure(message, e);
  }
}

const plan = (day: string) =>
  attempt(CAL.saveError, async () => {
    const p = await plans.add(w, day);
    onclose();
    undo.offer(CAL.plannedFor(planDay(day)), () => plans.remove(p.id));
  });

const remove = () =>
  attempt(EX.saveError, async () => {
    await own.remove(w.id);
    onclose();
  });
</script>

{#if sorting}
  <CollectionSheet workoutId={w.id} {onclose} />
{:else}
<Sheet title={w.name || ED.untitled} {onclose}>
  {#if !draft}
    <h3>{FIT.accept}</h3>
    <DayPicker onpick={plan} />
  {/if}
  {#if error && !asking}<p class="error" role="alert">{error}</p>{/if}
  <button class="pill outline" onclick={() => attempt(EX.saveError, () => adjustWorkout(w))}>{BR.adjust}</button>
  <button class="pill outline" onclick={() => (sorting = true)}>{COLL.title}</button>
  {#if own.get(w.id)}
    <button class="pill outline" onclick={() => attempt(EX.saveError, async () => router.go(await copyWorkout(w)))}>{ED.copyWorkout}</button>
    <button class="pill outline danger" onclick={() => (asking = true)}>{ED.removeWorkout}</button>
  {/if}
</Sheet>
{/if}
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
