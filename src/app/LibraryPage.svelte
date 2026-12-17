<script lang="ts">
import type { Workout } from '../core/timer/model';
import { LIB } from '../i18n/de';
import ExerciseList from './ExerciseList.svelte';
import { library } from './library.svelte';
import { type LibraryView, router } from './router.svelte';
import WorkoutList from './WorkoutList.svelte';

interface Props {
  view: LibraryView;
  workouts: readonly Workout[];
  onstart: (w: Workout) => void;
}
let { view, workouts, onstart }: Props = $props();
</script>

<main class="page">
  <h1 class="page-title">{LIB.title}</h1>
  <div class="seg" role="group" aria-label={LIB.title}>
    <button aria-pressed={view === 'workouts'} onclick={() => router.go({ tab: 'bibliothek', view: 'workouts' })}>
      {LIB.workouts} · {workouts.length}
    </button>
    <button aria-pressed={view === 'uebungen'} onclick={() => router.go({ tab: 'bibliothek', view: 'uebungen' })}>
      {LIB.exercises} · {library.exercises.length}
    </button>
  </div>

  {#if view === 'workouts'}
    <WorkoutList {workouts} {onstart} />
  {:else if library.status === 'error'}
    <p class="card note">{LIB.loadError}</p>
  {:else if library.status === 'loading'}
    <p class="card note">{LIB.loading}</p>
  {:else}
    <ExerciseList exercises={library.exercises} />
  {/if}
</main>

<style>
  .seg {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 4px;
    padding: 4px;
    border-radius: 999px;
    background: var(--chip);
  }
  .seg button {
    min-height: 48px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 650;
    color: var(--ink2);
  }
  .seg button[aria-pressed="true"] {
    background: var(--surf);
    color: var(--ink);
    font-weight: 750;
  }
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
