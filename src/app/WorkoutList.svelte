<script lang="ts">
import type { Workout } from '../core/timer/model';
import { formatLabel, T } from '../i18n/de';

interface Props {
  workouts: readonly Workout[];
  onstart: (w: Workout) => void;
}
let { workouts, onstart }: Props = $props();
</script>

<ul class="list">
  {#each workouts as w (w.id)}
    <li class="card">
      <h2>{w.name}</h2>
      <p class="modules">{w.modules.map((m) => formatLabel(m.format)).join(' · ')}</p>
      {#if w.description}<p class="desc">{w.description}</p>{/if}
      <button class="pill solid" onclick={() => onstart(w)} aria-label="{w.name} starten">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
        {T.start}
      </button>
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
  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 750;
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
</style>
