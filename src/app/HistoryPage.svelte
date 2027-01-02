<script module lang="ts">
/** Letzte Suche, für den Weg zurück (B-176). */
let last = keep('');
</script>

<script lang="ts">
import { searchWords } from '../core/library/filter';
import { byMonth } from '../core/workout/history';
import { countedNames, HL, WL } from '../i18n/de';
import CalendarHead from './CalendarHead.svelte';
import { counter, searchHistory } from './counted.svelte';
import HistoryRow from './HistoryRow.svelte';
import { historyLog } from './history.svelte';
import { keep } from './library-filter.svelte';
import ListStatus from './ListStatus.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import SearchField from './ui/SearchField.svelte';

// Kalender „Verlauf“ (E-180): alle gemachten Workouts, neueste zuerst, je Monat eine Karte.
let { date }: { date: string } = $props();

if (!router.returned) last = keep('');
const query = last;

const STEP = 6;
let limit = $state(STEP);
const all = $derived(historyLog.list);
const search = $derived(searchWords(query.value));
const found = $derived(searchHistory(all, search));
const months = $derived(byMonth(found));
const field = $derived({ value: query.value, label: HL.search, oninput: (v: string) => (query.value = v) });
const year = $derived(currentDay.iso.slice(0, 4));
</script>

<main class="page broad">
  <CalendarHead view="verlauf" {date} title={HL.title} search={all.length ? field : undefined}>
    {#snippet children(where)}{where || (all.length ? HL.count(all.length) : '')}{/snippet}
  </CalendarHead>

  {#if all.length}
    <SearchField {...field} />
    <ListStatus
      count={search.length ? WL.count(found.length, all.length, '') : undefined}
      none={found.length ? undefined : HL.none}
      reset={HL.resetSearch}
      onreset={() => (query.value = '')}
    />
  {/if}

  {#each months.slice(0, limit) as m (m.month)}
    <h2 class="section">{HL.month(m.month, m.entries.length, year)}</h2>
    <div class="card list">
      {#each m.entries as e (e.id)}
        <HistoryRow entry={e} families={countedNames(e.workout, counter().done(e).families)} />
      {/each}
    </div>
  {/each}
  {#if !all.length}<p class="card none">{historyLog.status === 'ready' ? HL.empty : '…'}</p>{/if}
  {#if months.length > limit}<button class="pill outline" onclick={() => (limit += STEP)}>{HL.older}</button>{/if}
</main>
