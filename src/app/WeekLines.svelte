<script lang="ts">
import { addDays, weekStart } from '../core/calendar/dates';
import { CAL } from '../i18n/de';
import { goals } from './goals.svelte';
import { currentDay } from './today.svelte';

// Zeitraum und ATP-Name einer Woche unter ihrem Titel, gleich in Woche und Planen (E-240, E-325).
let { date }: { date: string } = $props();
const start = $derived(weekStart(date));
const atp = $derived(goals.get(start)?.atp);
</script>

<span>{CAL.range(start, addDays(start, 6))}{start === weekStart(currentDay.iso) ? ` ${CAL.thisWeek}` : ''}</span>
{#if atp}<span class="atp">{atp}</span>{/if}

<style>
  span {
    display: block;
  }
  .atp {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 700;
    color: var(--ink);
  }
</style>
