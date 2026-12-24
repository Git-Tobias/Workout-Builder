<script lang="ts">
import { patternCounter } from '../core/calendar/week';
import { byMonth } from '../core/workout/history';
import { FAMILY_LABEL, HL } from '../i18n/de';
import CalendarTabs from './CalendarTabs.svelte';
import HistoryRow from './HistoryRow.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { currentDay } from './today.svelte';

// Kalender „Verlauf“ (E-180): alle gemachten Workouts, neueste zuerst, je Monat eine Karte.
let { date }: { date: string } = $props();

const STEP = 6;
let limit = $state(STEP);
const months = $derived(byMonth(historyLog.list));
const count = $derived(patternCounter(library.exercises));
const year = $derived(currentDay.iso.slice(0, 4));
</script>

<main class="page">
  <div>
    <h1 class="page-title">{HL.title}</h1>
    {#if historyLog.list.length}<p class="page-sub">{HL.count(historyLog.list.length)}</p>{/if}
  </div>
  <CalendarTabs view="verlauf" {date} />

  {#each months.slice(0, limit) as m (m.month)}
    <section>
      <h2>{HL.month(m.month, m.entries.length, year)}</h2>
      <div class="card list">
        {#each m.entries as e (e.id)}
          <HistoryRow entry={e} families={count.done(e).families.slice(0, 3).map((f) => FAMILY_LABEL[f]).join(' · ')} />
        {/each}
      </div>
    </section>
  {:else}
    <p class="card none">{historyLog.status === 'ready' ? HL.empty : '…'}</p>
  {/each}
  {#if months.length > limit}<button class="pill outline" onclick={() => (limit += STEP)}>{HL.older}</button>{/if}
</main>

<style>
  h2 {
    margin: 8px 4px 8px;
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.4px;
    text-transform: uppercase;
    color: var(--ink2);
  }
  .none {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
