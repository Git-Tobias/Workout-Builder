<script lang="ts">
import { weekDays, weekStart } from '../../core/calendar/dates';
import { openFamilies } from '../../core/calendar/goals';
import { familiesWith, weekPatterns } from '../../core/calendar/week';
import type { Workout } from '../../core/timer/model';
import { FAMILY_LABEL, GOALS } from '../../i18n/de';
import { goals } from '../goals.svelte';
import { historyLog } from '../history.svelte';
import { library } from '../library.svelte';
import { plans } from '../plans.svelte';
import { currentDay } from '../today.svelte';

// Bilanz gegen die Woche (E-083, E-144): Welche Muster sind diese Woche noch offen, und deckt dieses Workout sie ab?
interface Props {
  workout: Workout;
}
let { workout }: Props = $props();

const today = $derived(currentDay.iso);
const families = $derived(familiesWith(library.exercises));
const open = $derived(openFamilies(weekPatterns(weekDays(today), plans.list, historyLog.list, families), goals.get(weekStart(today))));
const covers = $derived(families(workout).filter((f) => open.includes(f)));
const label = (fs: readonly (keyof typeof FAMILY_LABEL)[]) => fs.map((f) => FAMILY_LABEL[f]).join(', ');
</script>

<div class="fit">
  <h3>{GOALS.weekFit}</h3>
  {#if open.length}
    <p>{GOALS.weekFitOpen(label(open))}</p>
    <p class:strong={covers.length > 0}>{covers.length ? GOALS.weekFitCovers(label(covers)) : GOALS.weekFitNone}</p>
  {:else}
    <p>{GOALS.weekFitDone}</p>
  {/if}
</div>

<style>
  .fit {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding-top: 10px;
    border-top: 1px solid var(--line);
  }
  h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 750;
  }
  p {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .strong {
    color: var(--acc-ink);
    font-weight: 700;
  }
</style>
