<script lang="ts">
import { byMonth } from '../core/workout/history';
import { FAMILY_LABEL, HL } from '../i18n/de';
import CalendarHead from './CalendarHead.svelte';
import { counter } from './counted.svelte';
import HistoryRow from './HistoryRow.svelte';
import { historyLog } from './history.svelte';
import { currentDay } from './today.svelte';

// Kalender „Verlauf“ (E-180): alle gemachten Workouts, neueste zuerst, je Monat eine Karte.
let { date }: { date: string } = $props();

const STEP = 6;
let limit = $state(STEP);
const months = $derived(byMonth(historyLog.list));
const year = $derived(currentDay.iso.slice(0, 4));
</script>

<main class="page">
  <CalendarHead view="verlauf" {date} title={HL.title}>
    {historyLog.list.length ? HL.count(historyLog.list.length) : ''}
  </CalendarHead>

  {#each months.slice(0, limit) as m (m.month)}
    <h2 class="section">{HL.month(m.month, m.entries.length, year)}</h2>
    <div class="card list">
      {#each m.entries as e (e.id)}
        <HistoryRow entry={e} families={counter().done(e).families.slice(0, 3).map((f) => FAMILY_LABEL[f]).join(' · ')} />
      {/each}
    </div>
  {:else}
    <p class="card none">{historyLog.status === 'ready' ? HL.empty : '…'}</p>
  {/each}
  {#if months.length > limit}<button class="pill outline" onclick={() => (limit += STEP)}>{HL.older}</button>{/if}
</main>
