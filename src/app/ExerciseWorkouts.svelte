<script lang="ts">
import { workoutsWith } from '../core/workout/find';
import { WL } from '../i18n/de';
import { CATALOG } from './catalog';
import { described } from './counted.svelte';
import { library } from './library.svelte';
import { router } from './router.svelte';
import ListCard from './ui/ListCard.svelte';
import WorkoutRow from './WorkoutRow.svelte';
import { workouts as own } from './workouts.svelte';

// „In 12 Workouts“ im Steckbrief (E-182): jedes Workout der Bibliothek mit dieser Übung, Zeilen wie in der Workout-Liste.
let { exerciseId }: { exerciseId: string } = $props();

const all = $derived([...own.list.map((workout) => ({ workout, source: 'own' as const })), ...CATALOG]);
const items = $derived(described(workoutsWith(all, library.exercises, exerciseId)));
const isDraft = (id: string) => own.get(id)?.status === 'draft';

/** Wie in der Bibliothek: Entwürfe öffnen den Editor, fertige das Briefing. */
const open = (id: string) => router.go(isDraft(id) ? { tab: 'bibliothek', view: 'bauen', id } : { tab: 'start', view: 'briefing', id });
</script>

<ListCard title={WL.inWorkouts(items.length)} {items} id={(w) => w.workout.id}>
  {#snippet row(w)}
    <div class="line"><WorkoutRow {w} draft={isDraft(w.workout.id)} onopen={() => open(w.workout.id)} /></div>
  {/snippet}
</ListCard>

<style>
  .line + :global(.line) {
    border-top: 1px solid var(--line);
  }
</style>
