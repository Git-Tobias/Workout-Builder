<script lang="ts">
import { dayItems } from '../core/calendar/week';
import { historyLog } from './history.svelte';
import { plans } from './plans.svelte';

// Punkt eines Tages im Kalender: gefüllt = gemacht, Ring = geplant, leer = nichts. Nur Bild.
let { date }: { date: string } = $props();

const items = $derived(dayItems(date, plans.list, historyLog.list));
const done = $derived(items.some((x) => x.kind === 'done'));
</script>

<span class={['mark', { done, planned: !done && items.length }]} aria-hidden="true"></span>

<style>
  .mark {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .done {
    background: var(--acc);
  }
  .planned {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
</style>
