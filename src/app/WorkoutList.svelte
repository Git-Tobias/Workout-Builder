<script lang="ts">
import type { Workout } from '../core/timer/model';
import { linkExercises, problems } from '../core/workout/edit';
import type { StoredWorkout } from '../core/workout/schema';
import { ED, formatLabel, T } from '../i18n/de';
import { library } from './library.svelte';
import { router } from './router.svelte';
import { workouts as store } from './workouts.svelte';

// Eigene Workouts (bearbeiten, starten) und Beispiele (starten oder als Kopie bearbeiten), M2.4.
interface Props {
  workouts: readonly Workout[];
  own?: readonly StoredWorkout[];
  onstart: (w: Workout) => void;
}
let { workouts, own = [], onstart }: Props = $props();

let error = $state('');

/** Unvollständiges öffnet den Editor, dort steht, was fehlt (Vollständigkeits-Check, Doku 15). */
function startOwn(w: StoredWorkout) {
  if (problems(w).length) router.go({ tab: 'bibliothek', view: 'bauen', id: w.id });
  else onstart(w);
}

async function copy(w: Workout) {
  try {
    const c = await store.create(linkExercises(w, library.exercises), ED.copyName(w.name));
    router.go({ tab: 'bibliothek', view: 'bauen', id: c.id });
  } catch (e) {
    error = String(e);
  }
}
</script>

{#if error}<p class="error" role="alert">{error}</p>{/if}
{#if own.length}
  <h2 class="section">{ED.own}</h2>
  <ul class="list">
    {#each own as w (w.id)}
      <li class="card">
        <div class="top">
          <h3>{w.name || ED.untitled}</h3>
          {#if w.status === 'draft'}<span class="badge">{ED.draft}</span>{/if}
        </div>
        <p class="modules">{w.modules.map((m) => formatLabel(m.format)).join(' · ')}</p>
        <div class="pair">
          <button class="pill outline" onclick={() => router.go({ tab: 'bibliothek', view: 'bauen', id: w.id })} aria-label="{w.name || ED.untitled} bearbeiten">{ED.edit}</button>
          <button class="pill solid" onclick={() => startOwn(w)} aria-label="{w.name || ED.untitled} starten">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
            {T.start}
          </button>
        </div>
      </li>
    {/each}
  </ul>
  <h2 class="section">{ED.examples}</h2>
{/if}
<ul class="list">
  {#each workouts as w (w.id)}
    <li class="card">
      <h3>{w.name}</h3>
      <p class="modules">{w.modules.map((m) => formatLabel(m.format)).join(' · ')}</p>
      {#if w.description}<p class="desc">{w.description}</p>{/if}
      <div class="pair">
        <button class="pill outline" onclick={() => copy(w)} aria-label="{w.name} als Kopie bearbeiten">{ED.editCopy}</button>
        <button class="pill solid" onclick={() => onstart(w)} aria-label="{w.name} starten">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          {T.start}
        </button>
      </div>
    </li>
  {/each}
</ul>

<style>
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .section {
    margin: 8px 0 0;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  .top {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  h3 {
    margin: 0;
    font-size: 22px;
    font-weight: 750;
  }
  .badge {
    padding: 2px 10px;
    border-radius: 999px;
    background: var(--warn-bg);
    color: var(--warn-fg);
    font-size: 13px;
    font-weight: 700;
  }
  p {
    margin: 0;
  }
  .modules {
    font-size: 14px;
    color: var(--ink2);
  }
  .desc {
    font-size: 14px;
    line-height: 1.4;
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
