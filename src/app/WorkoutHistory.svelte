<script lang="ts">
import type { Workout } from '../core/timer/model';
import { changesBetween } from '../core/workout/changes';
import { bestIds } from '../core/workout/history';
import { HL } from '../i18n/de';
import HistoryCard from './HistoryCard.svelte';
import HistoryRow from './HistoryRow.svelte';
import { historyLog } from './history.svelte';

// „Verlauf“ eines Workouts (E-180): jedes Mal mit Ergebnis. Im Briefing und auf der Ergebnis-Seite.
interface Props {
  workoutId: string;
  current?: string;
  /** Das Workout, wie es jetzt ist: sagt, was sich seit dem letzten Mal geändert hat (E-297). */
  now?: Workout;
}
let { workoutId, current, now }: Props = $props();

const entries = $derived(historyLog.list.filter((e) => e.workoutId === workoutId));
const best = $derived(bestIds(entries));
/** Je Mal, was gegenüber dem Mal davor anders war (E-297). */
const times = $derived(entries.map((entry, i) => ({ entry, before: entries[i + 1]?.workout })));
const news = $derived(now && entries[0] ? HL.changes(changesBetween(entries[0].workout, now)) : '');
</script>

<HistoryCard {times} {current} news={news && HL.sinceLast(news)}>
  {#snippet row({ entry, before })}
    <HistoryRow {entry} best={best.has(entry.id)} current={entry.id === current} changes={before && HL.changes(changesBetween(before, entry.workout))} />
  {/snippet}
</HistoryCard>
