<script lang="ts">
import type { Workout } from '../core/timer/model';
import { formatLabel, T } from '../i18n/de';

interface Props {
  workouts: readonly Workout[];
  resumable: Workout | undefined;
  onstart: (w: Workout) => void;
  onresume: () => void;
  ondiscard: () => void;
}
let { workouts, resumable, onstart, onresume, ondiscard }: Props = $props();
</script>

<main class="home">
  <h1>Start</h1>
  <p class="sub">Beispiel-Workouts, bis Editor und Bibliothek kommen.</p>

  {#if resumable}
    <section class="card resume" aria-labelledby="resume-title">
      <h2 id="resume-title">{T.running}</h2>
      <p>{resumable.name}</p>
      <div class="row">
        <button class="pill outline" onclick={ondiscard}>{T.discard}</button>
        <button class="pill solid" onclick={onresume}>{T.resume}</button>
      </div>
    </section>
  {/if}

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
</main>

<style>
  .home {
    max-width: 560px;
    margin: 0 auto;
    padding: 24px 20px 40px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h1 {
    margin: 0;
    font-size: 40px;
    line-height: 1.05;
    font-weight: 800;
    font-stretch: 125%;
    letter-spacing: -0.3px;
  }
  .sub {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .card {
    background: var(--surf);
    border-radius: 24px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .card h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 750;
  }
  .card p {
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
  .resume {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .row {
    display: flex;
    gap: 10px;
  }
  .pill {
    flex: 1;
    min-height: 52px;
    border-radius: 999px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 800;
  }
  .solid {
    background: var(--acc);
    color: var(--on-acc);
  }
  .outline {
    border: 2px solid var(--line2);
  }
</style>
