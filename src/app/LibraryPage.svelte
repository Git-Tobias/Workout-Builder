<script lang="ts">
import type { Workout } from '../core/timer/model';
import type { SourcedWorkout } from '../core/workout/find';
import { ED, EX, LIB, num } from '../i18n/de';
import ExerciseList from './ExerciseList.svelte';
import { library } from './library.svelte';
import { type LibraryView, router } from './router.svelte';
import Icon from './ui/Icon.svelte';
import Segmented from './ui/Segmented.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

interface Props {
  view: LibraryView;
  catalog: readonly SourcedWorkout[];
  onstart: (w: Workout) => void;
}
let { view, catalog, onstart }: Props = $props();

let error = $state('');
async function create() {
  try {
    const w = await own.create();
    router.go({ tab: 'bibliothek', view: 'bauen', id: w.id });
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
}
</script>

<main class="page">
  <div class="head">
    <h1 class="page-title">{LIB.title}</h1>
    {#if view === 'workouts'}
      <button class="plus" aria-label={ED.newWorkout} onclick={create}>
        <Icon name="plus" />
      </button>
    {:else}
      <button class="plus" aria-label={EX.newTitle} onclick={() => router.go({ tab: 'bibliothek', view: 'bearbeiten', id: 'neu' })}>
        <Icon name="plus" />
      </button>
    {/if}
  </div>
  <Segmented
    label={LIB.title}
    options={[
      { value: 'workouts', label: `${LIB.workouts} · ${num(catalog.length + own.list.length)}` },
      { value: 'uebungen', label: `${LIB.exercises} · ${num(library.exercises.length)}` },
    ]}
    value={view}
    onchange={(v) => router.go({ tab: 'bibliothek', view: v })}
  />

  {#if view === 'workouts'}
    {#if error}<p class="error" role="alert">{error}</p>{/if}
    <WorkoutList {catalog} own={own.list} {onstart} />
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
  .note {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
