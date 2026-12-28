<script lang="ts">
import type { Workout } from '../core/timer/model';
import { BR, CAL, COLL, ED, FIT, planDay } from '../i18n/de';
import { adjustWorkout, copyWorkout } from './adjust';
import CollectionSheet from './CollectionSheet.svelte';
import DayPicker from './DayPicker.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';
import { Saving } from './saving.svelte';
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
const saving = new Saving();

const plan = (day: string) =>
  saving.once(async () => {
    const p = await plans.add(w, day);
    onclose();
    undo.offer(CAL.plannedFor(planDay(day)), () => plans.remove(p.id));
  }, CAL.saveError);

async function remove() {
  if (await saving.run(() => own.remove(w.id))) onclose();
}
</script>

{#if sorting}
  <CollectionSheet workoutId={w.id} {onclose} />
{:else}
<Sheet title={w.name || ED.untitled} {onclose}>
  {#if !draft}
    <h3>{FIT.accept}</h3>
    <DayPicker onpick={plan} />
  {/if}
  {#if saving.error && !asking}<p class="error" role="alert">{saving.error}</p>{/if}
  <button class="pill outline" onclick={() => saving.once(() => adjustWorkout(w))}>{BR.adjust}</button>
  <button class="pill outline" onclick={() => (sorting = true)}>{COLL.title}</button>
  {#if own.get(w.id)}
    <button class="pill outline" onclick={() => saving.once(async () => router.go(await copyWorkout(w)))}>{ED.copyWorkout}</button>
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
    error={saving.error}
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
