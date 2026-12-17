<script lang="ts">
import { now } from '../adapters/clock';
import { type TimerView, UNDO_WINDOW_MS } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Workout } from '../core/timer/model';
import { moduleHeading, T } from '../i18n/de';

interface Props {
  workout: Workout;
  view: TimerView;
  onexit: () => void;
  /** Ergebnis nicht behalten (E-124). Bis Meilenstein 3 wird noch nichts gespeichert, dann trennen sich die Wege. */
  ondiscard: () => void;
  /** Versehentlich beendet? Die letzte Runde lässt sich kurz noch zurücknehmen (E-123). */
  onundo?: () => void;
}
let { workout, view, onexit, ondiscard, onundo }: Props = $props();

// Die Anzeige steht hier still; der Link verschwindet, wenn das Zeitfenster abgelaufen ist.
let undoOpen = $state(false);
$effect(() => {
  const ref = view.undoRef;
  undoOpen = ref !== undefined;
  if (ref === undefined) return;
  const t = setTimeout(() => (undoOpen = false), Math.max(0, ref + UNDO_WINDOW_MS - now()));
  return () => clearTimeout(t);
});

const time = (ms: number) => formatClock(ms, false);
</script>

<main class="results">
  <h1>{T.done}</h1>
  <p class="sub">{workout.name} · Brutto {time(view.workoutMs)}</p>
  <ul>
    {#each view.results as r (r.moduleIndex)}
      {@const m = workout.modules[r.moduleIndex]}
      <!-- Pausen-Module haben kein Ergebnis. -->
      {#if m && m.format.kind !== 'rest'}
        <li class="card">
          <h2>{moduleHeading(m)}</h2>
          {#if m.format.kind === 'amrap' || m.format.kind === 'amrapUntilCap'}
            <p class="value">{r.rounds} {T.rounds}{#if r.skipped}<span class="note"> · {T.endedEarly}</span>{/if}</p>
          {:else}
            <p class="value">
              {time(r.endMs - r.startMs)}{#if r.capped}<span class="note"> · {T.capped}</span>{:else if r.skipped}<span class="note"> · {T.endedEarly}</span>{/if}
            </p>
          {/if}
          {#if r.splitsMs.length > 1}
            <p class="splits">
              {#each r.splitsMs as s, i (i)}<span>{time(s - (r.splitsMs[i - 1] ?? 0))}</span>{/each}
            </p>
          {/if}
        </li>
      {/if}
    {/each}
  </ul>
  <p class="hint">Ergebnis eintragen und bewerten kommt mit Meilenstein 3.</p>
  {#if onundo && undoOpen}
    <button class="undo" onclick={onundo}>{T.undoLast}</button>
  {/if}
  <footer class="actions">
    <button class="pill outline" onclick={ondiscard}>{T.discard}</button>
    <button class="pill solid" onclick={onexit}>{T.back}</button>
  </footer>
</main>

<style>
  .results {
    max-width: 560px;
    margin: 0 auto;
    padding: 24px 20px calc(100px + env(safe-area-inset-bottom));
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
  }
  .sub,
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  /* Feste Aktionsleiste unten wie auf allen Unterseiten (Doku 18, Seitenarten). */
  .actions {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    max-width: 560px;
    margin: 0 auto;
    padding: 12px 20px calc(24px + env(safe-area-inset-bottom));
    background: var(--bg);
    display: grid;
    grid-template-columns: 1fr 2fr;
    gap: 10px;
  }
  .undo {
    min-height: 48px;
    font-size: 14px;
    color: var(--ink2);
    text-decoration: underline;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h2 {
    margin: 0 0 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  .value {
    margin: 0;
    font-size: 40px;
    font-weight: 800;
    font-stretch: 75%;
  }
  .note {
    font-size: 16px;
    color: var(--ink2);
  }
  .splits {
    margin: 8px 0 0;
    display: flex;
    gap: 8px;
  }
  .splits span {
    flex: 1;
    text-align: center;
    padding: 8px 0;
    border-radius: 14px;
    background: var(--chip);
    font-size: 16px;
    font-weight: 800;
  }
</style>
