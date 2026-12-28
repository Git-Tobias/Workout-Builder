<script lang="ts">
import type { Workout } from '../core/timer/model';
import { EX, LIB, num } from '../i18n/de';
import { withCatalog } from './collections.svelte';
import ExerciseList from './ExerciseList.svelte';
import { library } from './library.svelte';
import { libraryFilter } from './library-filter.svelte';
import NewWorkoutButton from './NewWorkoutButton.svelte';
import { type LibraryView, router } from './router.svelte';
import PlusButton from './ui/PlusButton.svelte';
import Segmented from './ui/Segmented.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

interface Props {
  view: LibraryView;
  onstart: (w: Workout) => void;
}
let { view, onstart }: Props = $props();
</script>

<main class="page">
  <div class="title-row">
    <h1 class="page-title">{LIB.title}</h1>
    {#if view === 'workouts'}
      <NewWorkoutButton />
    {:else}
      <PlusButton label={EX.newTitle} onclick={() => router.go({ tab: 'bibliothek', view: 'bearbeiten', id: 'neu' })} />
    {/if}
  </div>
  <Segmented
    label={LIB.title}
    options={[
      { value: 'workouts', label: `${LIB.workouts} · ${num(withCatalog(own.list).length)}` },
      { value: 'uebungen', label: `${LIB.exercises} · ${num(library.exercises.length)}` },
    ]}
    value={view}
    onchange={(v) => router.go({ tab: 'bibliothek', view: v })}
  />

  {#if view === 'workouts'}
    <WorkoutList kept={libraryFilter.workouts} own={own.list} {onstart} />
  {:else if library.status === 'error'}
    <p class="card note">{LIB.loadError}</p>
  {:else if library.status === 'loading'}
    <p class="card note">{LIB.loading}</p>
  {:else}
    <ExerciseList kept={libraryFilter.exercises} exercises={library.exercises} />
  {/if}
</main>

<style>
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
