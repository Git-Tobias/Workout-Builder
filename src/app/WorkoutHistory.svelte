<script lang="ts">
import { bestIds } from '../core/workout/history';
import { HL, WL } from '../i18n/de';
import HistoryRow from './HistoryRow.svelte';
import { historyLog } from './history.svelte';
import { currentDay } from './today.svelte';

// „Verlauf“ eines Workouts (E-180): wie oft, wann zuletzt und jedes Mal mit Ergebnis. Im Briefing und auf der Ergebnis-Seite.
interface Props {
  workoutId: string;
  current?: string;
}
let { workoutId, current }: Props = $props();

const FIRST = 5;
let all = $state(false);
const entries = $derived(historyLog.list.filter((e) => e.workoutId === workoutId));
const usage = $derived(historyLog.usage.get(workoutId));
const best = $derived(bestIds(entries));
// Das geöffnete Mal ist immer zu sehen, auch wenn es weiter hinten steht.
const shown = $derived(all || entries.findIndex((e) => e.id === current) >= FIRST ? entries : entries.slice(0, FIRST));
</script>

{#if usage}
  <section class="card">
    <h2>{HL.title}</h2>
    <p class="hint">{WL.usageLong(usage, currentDay.iso)}</p>
    <div>
      {#each shown as e (e.id)}<HistoryRow entry={e} best={best.has(e.id)} current={e.id === current} />{/each}
    </div>
    {#if shown.length < entries.length}<button class="all" onclick={() => (all = true)}>{HL.showAll(entries.length)}</button>{/if}
  </section>
{/if}

<style>
  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 750;
  }
  .hint {
    margin: 2px 0 8px;
    font-size: 13px;
    color: var(--ink2);
  }
  .all {
    width: 100%;
    min-height: 48px;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
    border-top: 1px solid var(--line);
  }
</style>
