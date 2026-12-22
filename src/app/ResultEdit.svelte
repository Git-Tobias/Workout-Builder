<script lang="ts">
import type { HistoryEntry } from '../core/workout/history';
import { draftOf, rateItems, reviewOf } from '../core/workout/review';
import { DA, ED, EX, HL, kgLabel, RANGE_LABEL } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import ReviewForm from './ReviewForm.svelte';
import { router } from './router.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import RpeCells from './ui/RpeCells.svelte';

// Ergebnis und Bewertung nachträglich ändern (E-180). Dieselben Felder wie „Danach“, aber ohne Angebote zu
// Gewicht und 1RM: die gehören zum Tag des Workouts.
let { entry }: { entry: HistoryEntry } = $props();

// Der Entwurf startet einmal mit dem gespeicherten Stand; App setzt die Seite je Eintrag neu auf.
// svelte-ignore state_referenced_locally
let draft = $state(draftOf(entry.review));
let error = $state('');
let asking = $state(false);
let busy = $state(false);

const lib = $derived(new Map(library.exercises.map((e) => [e.id, e])));
const items = $derived(rateItems(entry.workout, lib, equipment.bodyweight?.kg));
const targets = $derived(entry.review?.targets);
const page = $derived({ tab: 'kalender', view: 'ergebnis', id: entry.id } as const);
const more = $derived(
  [entry.review?.fun, entry.review?.stimulus, entry.review?.flow, entry.review?.again, entry.review?.note].some((x) => x !== undefined),
);

async function attempt(f: () => Promise<void>, then: () => void) {
  if (busy) return;
  busy = true;
  error = '';
  try {
    await f();
    then();
  } catch (e) {
    error = `${EX.saveError} ${String(e)}`;
  }
  busy = false;
}

function save() {
  const review = reviewOf(draft, targets);
  if (!review) {
    error = DA.needStars;
    return;
  }
  const rounds = { ...draft.rounds };
  void attempt(
    () =>
      historyLog.update(entry.id, (e) => ({
        ...e,
        results: e.results.map((r) => ({ ...r, rounds: rounds[r.moduleIndex] ?? r.rounds })),
        review,
      })),
    () => router.back(page),
  );
}

/** Nach dem Löschen gibt es die Ergebnis-Seite nicht mehr: zurück auf die Seite davor, sonst zur Liste. */
const remove = () => {
  // Vorher merken: nach dem Löschen ist der Eintrag weg.
  const back = entry.date;
  return attempt(
    () => historyLog.remove(entry.id),
    () => router.back({ tab: 'kalender', view: 'verlauf', date: back }, 2),
  );
};
</script>

<main class="page">
  <header class="bar">
    <button class="head-link plain" onclick={() => router.back(page)}>{EX.cancel}</button>
    <h1>{entry.workout.name || ED.untitled}</h1>
    <button class="head-link" onclick={save}>{EX.save}</button>
  </header>
  {#if error && !asking}<p class="error" role="alert">{error}</p>{/if}

  <ReviewForm workout={entry.workout} results={entry.results} bind:draft open={more}>
    {#snippet weights()}
      {#if items.length}
        <section class="card">
          <h2>{DA.weights}</h2>
          {#each items as it (it.key)}
            {@const target = targets?.[it.key]}
            <div class="ex">
              <b>{it.name}</b>
              <p class="hint">{[RANGE_LABEL[it.range], kgLabel(it.load) ?? ''].filter(Boolean).join(' · ')}</p>
              <RpeCells
                label={DA.rpeOf(it.name)}
                value={draft.rpe[it.key]}
                {...target === undefined ? {} : { target }}
                onchange={(x) => (draft.rpe[it.key] = x)}
              />
            </div>
          {/each}
        </section>
      {/if}
    {/snippet}
  </ReviewForm>

  <button class="pill outline danger" onclick={() => ((error = ''), (asking = true))}>{HL.remove}</button>
</main>

{#if asking}
  <ConfirmSheet title={HL.remove} text={HL.removeAsk(HL.day(entry.date))} confirmLabel={EX.deleteYes} onconfirm={remove} onclose={() => (asking = false)} {error} />
{/if}

<style>
  .bar {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    min-height: 48px;
    margin: -12px -8px 0;
  }
  .plain {
    font-weight: 600;
    color: var(--ink);
  }
  h1 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .ex {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .ex b {
    font-size: 16px;
    font-weight: 800;
  }
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
</style>
