<script lang="ts">
import { weekStart } from '../core/calendar/dates';
import { hasGoals } from '../core/calendar/goals';
import { relevant } from '../core/calendar/progress';
import type { PatternFamily } from '../core/library/exercise';
import { CAL } from '../i18n/de';
import { goals } from './goals.svelte';
import PatternOverview from './PatternOverview.svelte';
import { progressOf } from './progress.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';

// Karte „Bewegungsmuster“ mit dem Weg zu den Wochenzielen, gleich in Woche und Planen (E-203, E-325).
interface Props {
  date: string;
  /** Führt in den Fortschritt; ohne sie sind die Felder nur Anzeige. */
  onopen?: (f: PatternFamily) => void;
}
let { date, onopen }: Props = $props();
const start = $derived(weekStart(date));
const rows = $derived(relevant(progressOf(date, 1)));
const some = $derived(hasGoals(goals.get(start)));
</script>

<section class="card">
  <div>
    <h2>{CAL.patterns}</h2>
    <button aria-label={some ? CAL.goalsOpen : CAL.setGoals} onclick={() => router.go({ tab: 'kalender', view: 'ziele', date })}>{some ? CAL.goals : CAL.setGoals}</button>
  </div>
  {#if rows.length}<PatternOverview {rows} {...onopen ? { onopen } : {}} />
  {:else}<p class="none">{start < weekStart(currentDay.iso) ? CAL.nothingDone : CAL.noPatterns}</p>{/if}
</section>

<style>
  section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  button {
    position: relative;
    font-weight: 750;
    color: var(--acc-ink);
  }
  button::after {
    content: "";
    position: absolute;
    inset: -15px -6px;
  }
</style>
