<script lang="ts">
import type { ExerciseSet } from '../core/workout/exercise-history';
import type { HistoryEntry } from '../core/workout/history';
import { ED, HL, kgLabel, mainScoreLabel, rampLabel, scaleLabel } from '../i18n/de';
import { router } from './router.svelte';
import DayCell from './ui/DayCell.svelte';
import Parts from './ui/Parts.svelte';
import StarsView from './ui/StarsView.svelte';

// Ein gemachtes Mal als Zeile (E-180): im Kalender mit Tag, Name und Mustern, im Workout mit Datum,
// im Steckbrief einer Übung mit Datum, Name und statt des Ergebnisses den Lasten (E-181).
interface Props {
  entry: HistoryEntry;
  /** Bestes vergleichbares Mal; nur im Verlauf eines Workouts, wo man es vergleichen kann. */
  best?: boolean;
  /** Muster; nur in der Kalender-Liste, dort steht auch der Name. */
  families?: string | undefined;
  /** Lasten und RPE der Übung; nur im Steckbrief. */
  sets?: readonly ExerciseSet[] | undefined;
  /** Was gegenüber dem Mal davor anders war (E-297); nur im Verlauf eines Workouts. */
  changes?: string | undefined;
  /** Das gerade geöffnete Mal: hervorgehoben, nicht antippbar. */
  current?: boolean;
}
let { entry, best = false, families, sets, changes, current = false }: Props = $props();
const name = $derived(entry.workout.name || ED.untitled);
const stars = $derived(entry.review?.stars);
/** Ältere Einträge sagen nur, dass die Last eine andere war (E-213). */
const scale = $derived(scaleLabel(entry.review?.scale, entry.workout.today));
const sub = $derived(sets ? [name, scale].filter(Boolean).join(' · ') : (families ?? changes));
</script>

{#snippet body()}
  {#if families !== undefined}<DayCell date={entry.date} />{/if}
  <span class="text">
    <b>{families === undefined ? HL.day(entry.date) : name}</b>
    {#if sub}<small><Parts text={sub} /></small>{/if}
    {#if !sets && families === undefined && stars}<StarsView value={stars} />{/if}
  </span>
  <span class="res">
    {#each sets ?? [] as s (s.key)}
      {const label = $derived(s.also ? rampLabel([s.load, ...s.also]) : kgLabel(s.load))}
      <!-- Steigt das Gewicht je Runde, wandert der Bereich mit: Einer allein stimmt dann nicht. -->
      {const detail = $derived([(!s.also && s.load.range) || '', s.rpe === undefined ? '' : HL.rpe(s.rpe)].filter(Boolean).join(' · '))}
      {#if label}<b>{label}</b>{/if}
      {#if detail}<small>{detail}</small>{/if}
    {:else}
      {#if !sets}<b>{mainScoreLabel(entry)}</b>{/if}
    {/each}
    {#if best}<small class="best">{HL.best}</small>{/if}
    {#if families !== undefined && stars}<StarsView value={stars} />{/if}
  </span>
{/snippet}

{#if current}
  <div class="row current" aria-current="true">{@render body()}</div>
{:else}
  <button class="row" onclick={() => router.go({ tab: 'kalender', view: 'ergebnis', id: entry.id })}>{@render body()}</button>
{/if}

<style>
  .row {
    width: 100%;
    min-height: 64px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 0;
    text-align: left;
    color: var(--ink);
    border-top: 1px solid var(--line);
  }
  .row:first-child {
    border-top: 0;
  }
  .current {
    margin: 0 -10px;
    width: auto;
    padding: 8px 10px;
    border-radius: var(--r-inner);
    border-color: transparent;
    background: var(--acc-soft);
  }
  .current + :global(button) {
    border-color: transparent;
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .text b {
    font-size: 16px;
    font-weight: 750;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  small {
    font-size: 13px;
    color: var(--ink2);
  }
  .res {
    flex: none;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
  }
  .res b {
    font-size: 14px;
    font-weight: 800;
    white-space: nowrap;
  }
  /* Mehrere Lasten einer Übung: Gewicht und Angabe gehören sichtbar zusammen. */
  .res small + b {
    margin-top: 6px;
  }
  .res .best {
    font-weight: 700;
    color: var(--acc-ink);
  }
</style>
