<script lang="ts">
import { exerciseHistory } from '../core/workout/exercise-history';
import HistoryCard from './HistoryCard.svelte';
import HistoryRow from './HistoryRow.svelte';
import { historyLog } from './history.svelte';

// „Verlauf“ einer Übung im Steckbrief (E-181): jedes Mal mit Workout, Last und RPE.
let { exerciseId }: { exerciseId: string } = $props();
const times = $derived(exerciseHistory(historyLog.list, exerciseId));
</script>

<HistoryCard {times}>
  {#snippet row({ entry, sets })}<HistoryRow {entry} {sets} />{/snippet}
</HistoryCard>
