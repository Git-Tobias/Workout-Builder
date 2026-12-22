<script lang="ts">
import { bestIds } from '../core/workout/history';
import HistoryCard from './HistoryCard.svelte';
import HistoryRow from './HistoryRow.svelte';
import { historyLog } from './history.svelte';

// „Verlauf“ eines Workouts (E-180): jedes Mal mit Ergebnis. Im Briefing und auf der Ergebnis-Seite.
interface Props {
  workoutId: string;
  current?: string;
}
let { workoutId, current }: Props = $props();

const entries = $derived(historyLog.list.filter((e) => e.workoutId === workoutId));
const best = $derived(bestIds(entries));
const times = $derived(entries.map((entry) => ({ entry })));
</script>

<HistoryCard {times} {current}>
  {#snippet row({ entry })}<HistoryRow {entry} best={best.has(entry.id)} current={entry.id === current} />{/snippet}
</HistoryCard>
