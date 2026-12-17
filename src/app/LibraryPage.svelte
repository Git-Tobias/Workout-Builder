<script lang="ts">
import type { Workout } from '../core/timer/model';
import { EX, LIB } from '../i18n/de';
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
  <div class="head">
    <h1 class="page-title">{LIB.title}</h1>
    {#if view === 'uebungen'}
      <button class="plus" aria-label={EX.newTitle} onclick={() => router.go({ tab: 'bibliothek', view: 'bearbeiten', id: 'neu' })}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" /></svg>
      </button>
    {/if}
  </div>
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
  .head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
  }
  /* Symbolknopf 40 px sichtbar, Tippfläche 48 px (E-097). */
  .plus {
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--acc);
    color: var(--on-acc);
  }
  .plus::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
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
