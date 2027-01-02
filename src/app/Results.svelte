<script lang="ts">
import { now, todayIso } from '../adapters/clock';
import { followsBody } from '../core/library/exercise';
import { type TimerView, UNDO_WINDOW_MS } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Workout } from '../core/timer/model';
import { bodyKg, loadOfExtra, totalOf } from '../core/workout/body';
import { grossOf, mainResult, shortIds } from '../core/workout/history';
import {
  fitting,
  loadWith,
  type NextOption,
  nextFor,
  nextRounds,
  paceNow,
  type Step,
  sharedAmount,
  timesInRow,
} from '../core/workout/next';
import {
  draftOf,
  type E1rmHint,
  e1rmHints,
  guessesOf,
  hasMore,
  inputOf,
  type MaxHint,
  maxHints,
  nextLoad,
  type Offer,
  offerFor,
  offerLoads,
  type RateItem,
  type ReviewInput,
  rateItems,
  reviewOf,
  stepOf,
  verdictOf,
  withAccepted,
} from '../core/workout/review';
import { BWT, CAL, DA, ED, kg, kgLabel, kgLabels, NEXT, RANGE_LABEL, T, W, WL } from '../i18n/de';
import { equipment } from './equipment.svelte';
import { type Finished, historyLog } from './history.svelte';
import { library } from './library.svelte';
import NextCard, { type NextRow } from './NextCard.svelte';
import { problem } from './problems';
import ReviewForm from './ReviewForm.svelte';
import DoneMark from './ui/DoneMark.svelte';
import PageHead from './ui/PageHead.svelte';
import RpeCells from './ui/RpeCells.svelte';
import { workouts } from './workouts.svelte';

// „Danach“ (Variante A, eine Seite, E-085, E-145): Ergebnis aus dem Timer prüfen, Sterne (Pflicht),
// Gesamt-RPE, je Übung eine RPE-Reihe, Vorschläge für das nächste Mal, 1RM-Hinweis, mehr aufklappbar.
// Übernommen wird erst beim Speichern; „Verwerfen“ ändert nichts.
interface Props {
  workout: Workout;
  view: TimerView;
  /** Eingaben von vor dem Schließen der App; `onkeep` sichert jede Änderung (E-206). */
  input: ReviewInput | undefined;
  onkeep: (input: ReviewInput) => void;
  onsave: (finished: Finished) => Promise<void>;
  ondiscard: () => void;
  /** Versehentlich beendet? Kurz führt es noch zurück in den Timer (E-123, E-345). */
  onundo?: () => void;
  /** Es wird gerade gespeichert: Bis das Ergebnis feststeht, führt kein anderer Weg hinaus (B-142). */
  saving: boolean;
}
let { workout, view, input, onkeep, onsave, ondiscard, onundo, saving = $bindable() }: Props = $props();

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

// —— Eingaben ——
// Nur der Anfangswert zählt: Danach gelten die Eingaben hier.
// svelte-ignore state_referenced_locally
const kept = input;
let draft = $state(draftOf(kept?.review));
const rpe = $derived(draft.rpe);
/** Gewählte Vorschläge und Ja/Nein je 1RM-Hinweis. Der Schlüssel enthält das Neue: Steht etwas anderes da, ist nichts gewählt (B-144). */
const hintKey = (h: E1rmHint) => `${h.exerciseId}→${h.to}`;
const maxKey = (h: MaxHint) => `${h.exerciseId}→${h.to} Wdh`;
let offerSaid = $state<Record<string, boolean>>({ ...kept?.offers });
let hintSaid = $state<Record<string, boolean>>({ ...kept?.hints });

// —— Abgeleitet ——
const lib = $derived(library.byId);
const bodyweight = $derived(equipment.bodyweight?.kg);
const items = $derived(rateItems(workout, view.results, lib, bodyweight, draft));

// Samt Schätzung bei Max: Eine Korrektur ist die Abweichung davon, ein neues Tempo darf sie nicht ändern (B-136).
$effect(() => onkeep({ review: inputOf(draft, guessesOf(workout, lib)), offers: { ...offerSaid }, hints: { ...hintSaid } }));
const loc = $derived(equipment.location(workout.place));

function loadsFor(it: RateItem): number[] | undefined {
  const ex = lib.get(it.exerciseId);
  return ex && offerLoads(ex, it.load, loc, bodyweight);
}
const stepFor = (it: RateItem) => stepOf(lib.get(it.exerciseId));
const short = $derived(shortIds(workout, view.results, draft, lib));
const context = $derived({ workout, own: workouts.get(workout.id), lib, short, results: view.results, done: draft });

interface Choice {
  readonly key: string;
  readonly label: string;
  readonly option: Pick<NextOption, 'offer' | 'steps'>;
}
type Row = Omit<NextRow, 'options'> & {
  readonly options: readonly Choice[];
  /** Fehlt bei Runden und Schema. */
  readonly exercise?: string;
};

function rowOf(it: RateItem): Row | undefined {
  const ist = rpe[it.key];
  const ex = lib.get(it.exerciseId);
  if (ist === undefined || !ex) return undefined;
  const offer = offerFor(it, ist, loadsFor(it), stepFor(it));
  const moved = offer && (followsBody(ex) ? totalOf(ex, offer.to, bodyweight) : offer.to);
  const options = nextFor(it, ist, offer, moved, context).map((option) => {
    const label = NEXT.value(option.amount && { ...option.amount, value: option.amount.to }, option.load, option.pace?.to);
    return { key: `${it.key}→${label}`, label, option };
  });
  if (!options.length) return undefined;
  const load = it.planned === undefined ? undefined : loadWith(ex, it.load, it.planned);
  const times = timesInRow(it, ist, workout, historyLog.list, lib);
  const again = times > 1 && { again: NEXT.again(times, verdictOf(ist, it) === 'light') };
  return {
    key: it.key,
    name: it.name,
    exercise: it.name,
    now: NEXT.value(sharedAmount(workout, it.entryIds), load, paceNow(it, context)),
    ...again,
    options,
  };
}

const rounds = $derived.by((): Row[] => {
  const main = mainResult({ workout, results: view.results, review: draft });
  const next = main && nextRounds(main, draft.sessionRpe, draft, context);
  if (!next) return [];
  const { step, sec } = next;
  const [name, now, label] =
    step.kind === 'schema'
      ? [NEXT.schema, NEXT.schemaNow(step.from, sec), step.to.join('-')]
      : [NEXT.rounds, NEXT.roundsNow(step.from, sec), NEXT.roundsTo(step.to)];
  return [{ key: 'rounds', name, now, options: [{ key: `rounds→${label}`, label, option: { steps: [step] } }] }];
});
/** Nur für heute leichter oder schwerer: Die RPE sagt nichts über das Original (E-298). */
const nextRows = $derived(workout.today ? [] : [...rounds, ...items.flatMap((it) => rowOf(it) ?? [])]);
const hasNext = $derived(new Set(nextRows.map((r) => r.key)));

/** Gewählt ist, was zusammen passt; das zuletzt Angetippte geht vor. */
const chosen = $derived.by(() => {
  const shown = new Map(nextRows.flatMap((r) => r.options.map((o) => [o.key, { key: o.key, ...o.option }])));
  const said = Object.keys(offerSaid).reverse();
  return fitting(
    said.flatMap((key) => shown.get(key) ?? []),
    context,
  );
});
const isChosen = (key: string) => chosen.some((o) => o.key === key);

function choose(row: NextRow, key: string) {
  const on = !isChosen(key);
  for (const o of row.options) delete offerSaid[o.key];
  if (on) offerSaid[key] = true;
  // Was dadurch weicht, kommt nicht von selbst wieder.
  for (const o of nextRows.flatMap((r) => r.options)) if (!isChosen(o.key)) delete offerSaid[o.key];
}
const hints = $derived(
  e1rmHints(
    items.filter((it) => !short.has(it.exerciseId)),
    { rpe },
    lib,
    bodyweight,
  ),
);

const newMax = $derived(maxHints(workout, view.results, lib, draft));

// Bestätigte Gewichte, 1RM, Max-Wdh und der Eintrag im Verlauf werden zusammen gespeichert; scheitert etwas, ist nichts gespeichert
// und die Seite bleibt mit Meldung offen (B-030, B-142). Während des Speicherns ist alles gesperrt, was hinausführt.
let error = $state('');

async function save() {
  const targets = Object.fromEntries(items.map((it) => [it.key, it.targetRpe]));
  const review = reviewOf(draft, targets, guessesOf(workout, lib));
  if (!review || saving) return;
  const steps: Step[] = chosen.flatMap((o) => o.steps);
  const taken = {
    offers: chosen.flatMap((o) => o.offer ?? []),
    oneRms: hints.filter((h) => hintSaid[hintKey(h)]),
    maxReps: newMax.filter((h) => hintSaid[maxKey(h)]),
  };
  const ids = new Set(Object.values(taken).flatMap((list) => list.map((x) => x.exerciseId)));
  const date = todayIso(new Date(view.endedAt ?? now()));
  const exercises = [...ids].flatMap((id) => {
    const ex = lib.get(id);
    return ex ? [withAccepted(ex, taken, date, bodyweight)] : [];
  });
  saving = true;
  error = '';
  try {
    const told = nextRows.flatMap((r) =>
      r.options.filter((o) => isChosen(o.key)).map((o) => [r.exercise, o.label].filter(Boolean).join(' ')),
    );
    await onsave({ results: view.results, review, exercises, steps, told });
  } catch (e) {
    console.error('Durchführung ließ sich nicht speichern:', e);
    error = problem(WL.saveError, e);
    saving = false;
  }
}

const chipOf = (it: RateItem) => kgLabels([it.load, ...(it.also ?? [])]);
const nameOf = (h: { readonly exerciseId: string }) => lib.get(h.exerciseId)?.name ?? '';
const isBody = (id: string) => {
  const ex = lib.get(id);
  return !!ex && followsBody(ex);
};
/** Was die Gesamtlast eines 1RM heute heißt: „BW + 35 kg“. */
function todayOf(h: E1rmHint): string {
  const ex = lib.get(h.exerciseId);
  if (!ex || !followsBody(ex) || bodyweight === undefined) return '';
  return `${kgLabel(loadOfExtra(Math.round((h.to - bodyKg(ex, bodyweight)) * 10) / 10))} · `;
}
/** Warum es kein Angebot gibt. */
function noOffer(it: RateItem, up: boolean): string {
  if (!isBody(it.exerciseId)) return DA.noOffer(up);
  return bodyweight === undefined ? BWT.noBodyweight : DA.noExtra(up);
}
</script>

<!-- Annehmen oder ablehnen, danach die Wahl mit „Ändern“. -->
{#snippet said(key: string)}
  {#if hintSaid[key] === undefined}
    <div class="yn">
      <button class="pill soft" onclick={() => (hintSaid[key] = true)}>{DA.accept}</button>
      <button class="pill outline" onclick={() => (hintSaid[key] = false)}>{DA.reject}</button>
    </div>
  {:else}
    <div class="said">
      <span>{hintSaid[key] ? DA.takenYes : DA.takenNo}</span>
      <button class="link" onclick={() => delete hintSaid[key]}>{DA.change}</button>
    </div>
  {/if}
{/snippet}

<main class="results with-actionbar">
  <PageHead title={T.done} kind="done">
    {#snippet mark()}<DoneMark />{/snippet}
    {#snippet actions()}
      <!-- Oben, denn wer versehentlich beendet hat, sucht es sofort; neben dem Titel verschiebt sich nichts, wenn es geht. -->
      {#if onundo && undoOpen && view.undoKind}
        <button class="undo" disabled={saving} onclick={onundo}>{T.undo[view.undoKind]}</button>
      {/if}
    {/snippet}
    {#snippet children()}
      <p class="sub about">
        <span>{workout.name || ED.untitled}</span><span>{'\u00a0· '}{CAL.gross(time(grossOf({ workout, grossMs: view.workoutMs, results: view.results, review: draft })))}</span>
      </p>
    {/snippet}
  </PageHead>

  <ReviewForm {workout} results={view.results} bind:draft open={hasMore(kept?.review)}>
    {#snippet weights()}
      {#if items.length}
        <section class="card">
          <h2>{DA.weights}</h2>
          <p class="hint">{DA.weightsHint}</p>
          {#each items as it (it.key)}
            {const ist = $derived(rpe[it.key])}
            {const v = $derived(ist === undefined ? undefined : verdictOf(ist, it))}
            <div class="ex">
              <div class="ex-head">
                <span class="name">{it.name}{#if chipOf(it)}{' '}<span class="kg">{chipOf(it)}</span>{/if}</span>
                <span class={['verdict', { open: v === undefined }]}>{v ? DA.verdict[v] : DA.verdict.open}</span>
              </div>
              <p class="hint">{DA.target(it.targetRpe, it.verdictOnly ? undefined : RANGE_LABEL[it.range])}</p>
              <RpeCells label={DA.rpeOf(it.name)} value={ist} target={it.targetRpe} onchange={(x) => (draft.rpe[it.key] = x)} />
              {#if v && !workout.today && !it.verdictOnly && !hasNext.has(it.key) && (v !== 'ok' || it.kg !== it.planned) && ist !== undefined && nextLoad(it, ist, loadsFor(it), stepFor(it)) === undefined}
                <p class="hint">{noOffer(it, v === 'light')}</p>
              {/if}
            </div>
          {/each}
        </section>
      {/if}

      {#if nextRows.length}<NextCard rows={nextRows} chosen={isChosen} onchoose={choose} />{/if}

      {#each hints as h (h.exerciseId)}
        <section class="card">
          <div class="head"><h2>{DA.e1rm(nameOf(h))}</h2><span>{DA.e1rmFrom(h.reps, h.rpe)}</span></div>
          <p class="e1rm"><span class="big">{kg(h.to)}</span> <span class="hint">{todayOf(h)}{DA.e1rmBefore(h.from)}</span></p>
          {@render said(hintKey(h))}
          <p class="hint">{DA.weightsStay}</p>
        </section>
      {/each}

      {#each newMax as h (h.exerciseId)}
        <section class="card">
          <h2>{DA.newMax(nameOf(h))}</h2>
          {#if h.sets > 1}<p class="hint">{DA.maxFrom(h.total, h.sets, h.to)}</p>{/if}
          <p class="e1rm"><span class="big">{W.reps(h.to)}</span> <span class="hint">{DA.maxBefore(h.from)}</span></p>
          {@render said(maxKey(h))}
          <p class="hint">{DA.maxRule}</p>
        </section>
      {/each}
    {/snippet}
  </ReviewForm>

  {#if draft.stars === undefined}<p class="hint center">{DA.needStars}</p>{/if}
  <!-- „Speichern“ steht immer unten im Bild, die Meldung am Ende der Seite: also hinscrollen. -->
  {#if error}<p class="error" role="alert" {@attach (el) => el.scrollIntoView({ block: 'center' })}>{error}</p>{/if}
  <footer class="actionbar">
    <button class="pill outline danger" disabled={saving} onclick={ondiscard}>{T.discard}</button>
    <button class="pill solid" disabled={draft.stars === undefined || saving} onclick={save}>{T.keep}</button>
  </footer>
</main>

<style>
  .results {
    max-width: 560px;
    margin: 0 auto;
    padding-top: 24px;
    padding-left: 20px;
    padding-right: 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  /* Eine Zeile, damit sie auch im festen Kopf Platz hat: Der Name kürzt, die Zeit bleibt. */
  .about {
    display: flex;
    white-space: nowrap;
  }
  .about span:first-child {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .center {
    text-align: center;
  }
  .head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 8px;
  }
  .head > span {
    font-size: 13px;
    color: var(--ink2);
    white-space: nowrap;
  }
  .big {
    font-size: 40px;
    font-weight: 800;
    font-stretch: 75%;
    min-width: 44px;
    text-align: center;
    line-height: 1;
  }
  .ex {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }
  .ex-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }
  .name {
    font-size: 16px;
    font-weight: 750;
  }
  .kg {
    display: inline-flex;
    align-items: center;
    height: 28px;
    padding: 0 10px;
    border-radius: 999px;
    background: var(--acc-soft);
    color: var(--acc-ink);
    font-size: 13px;
    font-weight: 700;
  }
  .verdict {
    font-size: 14px;
    font-weight: 800;
    color: var(--acc-ink);
    white-space: nowrap;
  }
  .verdict.open {
    color: var(--ink2);
  }
  .yn {
    display: flex;
    gap: 8px;
  }
  .yn .pill {
    flex: 1;
    min-height: 48px;
    font-size: 14px;
  }
  .soft {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .said {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 48px;
    font-size: 14px;
    font-weight: 700;
  }
  .link {
    min-height: 48px;
    padding: 0 8px;
    font-size: 14px;
    color: var(--acc-ink);
    text-decoration: underline;
  }
  .e1rm {
    margin: 0;
    display: flex;
    align-items: baseline;
    gap: 10px;
  }
  .undo {
    min-height: 48px;
    padding: 0;
    text-align: right;
    font-size: 14px;
    color: var(--ink2);
    text-decoration: underline;
  }
</style>
