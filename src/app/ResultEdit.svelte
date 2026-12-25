<script lang="ts">
import type { HistoryEntry } from '../core/workout/history';
import { loggedGaps, minutesOf, withLogged } from '../core/workout/logged';
import { draftOf, editRows, guessesOf, hasMore, reviewOf } from '../core/workout/review';
import { DA, ED, EX, failure, HL, kgLabels, LOG } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { historyLog } from './history.svelte';
import LogFields from './LogFields.svelte';
import { library } from './library.svelte';
import ReviewForm from './ReviewForm.svelte';
import { router, shows } from './router.svelte';
import ConfirmSheet from './ui/ConfirmSheet.svelte';
import RpeCells from './ui/RpeCells.svelte';

// Ergebnis und Bewertung nachträglich ändern (E-180). Dieselben Felder wie „Danach“, aber ohne Angebote zu
// Gewicht und 1RM: die gehören zum Tag des Workouts.
let { entry }: { entry: HistoryEntry } = $props();

// Der Entwurf startet einmal mit dem gespeicherten Stand; App setzt die Seite je Eintrag neu auf.
// svelte-ignore state_referenced_locally
let draft = $state(draftOf(entry.review));
// svelte-ignore state_referenced_locally
let logged = $state({ name: entry.workout.name, patterns: entry.patterns ?? [], minutes: minutesOf(entry) as number | undefined });
let error = $state('');
let asking = $state(false);
let busy = $state(false);

const lib = $derived(library.byId);
const items = $derived(editRows(entry.workout, entry.results, entry.review, lib, equipment.bodyweight?.kg, draft.loads));
const targets = $derived(entry.review?.targets);
const page = $derived({ tab: 'kalender', view: 'ergebnis', id: entry.id } as const);

async function attempt(f: () => Promise<void>, then: () => void) {
  if (busy) return;
  busy = true;
  error = '';
  try {
    await f();
    then();
  } catch (e) {
    error = failure(EX.saveError, e);
  }
  busy = false;
}

function save() {
  const review = reviewOf(draft, targets, guessesOf(entry.workout, lib), entry.logged);
  const gaps = entry.logged ? loggedGaps({ ...logged, free: !!entry.patterns, rpe: draft.sessionRpe }) : [];
  if (!review || gaps.length) {
    error = entry.logged ? LOG.missing(gaps) : DA.needStars;
    return;
  }
  void attempt(
    () => historyLog.update(entry.id, (e) => ({ ...(e.logged ? withLogged(e, logged) : e), review })),
    () => router.back(page),
  );
}

/** Nach dem Löschen gibt es die Ergebnis-Seite nicht mehr: zurück auf die Seite davor, sonst zur Liste. */
const remove = () => {
  // Vorher merken: nach dem Löschen ist der Eintrag weg.
  const { id, date } = entry;
  return attempt(
    () => historyLog.remove(id),
    () => router.back({ tab: 'kalender', view: 'verlauf', date }, shows(id)),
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

  {#if entry.logged}<LogFields free={!!entry.patterns} bind:name={logged.name} bind:patterns={logged.patterns} bind:minutes={logged.minutes} bind:rpe={draft.sessionRpe} />{/if}
  <ReviewForm workout={entry.workout} results={entry.results} logged={!!entry.logged} bind:draft open={hasMore(entry.review) || (!!entry.logged && !!entry.review?.stars)}>
    {#snippet weights()}
      {#if items.length}
        <section class="card">
          <h2>{DA.weights}</h2>
          {#each items as it (it.key)}
            {const target = $derived(targets?.[it.key])}
            <div class="ex">
              <b>{it.name}</b>
              <p class="hint">{[it.range ?? '', kgLabels([it.load, ...(it.also ?? [])])].filter(Boolean).join(' · ')}</p>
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
