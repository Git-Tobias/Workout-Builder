<script lang="ts">
import { now, todayIso } from '../adapters/clock';
import { signedLoads } from '../core/equipment/extra';
import { loadsOf } from '../core/equipment/loads';
import { gearFor } from '../core/equipment/location';
import { extrasOf, followsBody } from '../core/library/exercise';
import { type ModuleResult, type TimerView, UNDO_WINDOW_MS } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Workout } from '../core/timer/model';
import { bodyKg, loadOfExtra, totalOf } from '../core/workout/body';
import {
  BARBELL_STEP_KG,
  type E1rmHint,
  e1rmHints,
  type Offer,
  offerFor,
  type RateItem,
  type Review,
  rateItems,
  verdictOf,
  withAccepted,
} from '../core/workout/review';
import { BWT, DA, EX, kg, kgLabel, moduleHeading, num, RANGE_LABEL, T } from '../i18n/de';
import { equipment } from './equipment.svelte';
import type { Finished } from './history.svelte';
import { library } from './library.svelte';
import RpeCells from './ui/RpeCells.svelte';
import Segmented from './ui/Segmented.svelte';
import Stars from './ui/Stars.svelte';

// „Danach“ (Variante A, eine Seite, E-085, E-145): Ergebnis aus dem Timer prüfen, Sterne (Pflicht),
// Gesamt-RPE, je Übung mit Last eine RPE-Reihe mit Steigern/Senken, 1RM-Hinweis, mehr aufklappbar.
// Übernommen wird erst beim Speichern; „Verwerfen“ ändert nichts.
interface Props {
  workout: Workout;
  view: TimerView;
  onsave: (finished: Finished) => void;
  ondiscard: () => void;
  /** Versehentlich beendet? Die letzte Runde lässt sich kurz noch zurücknehmen (E-123). */
  onundo?: () => void;
}
let { workout, view, onsave, ondiscard, onundo }: Props = $props();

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
const isAmrap = (i: number) => {
  const k = workout.modules[i]?.format.kind;
  return k === 'amrap' || k === 'amrapUntilCap';
};

// —— Eingaben ——
let rounds = $state<Record<number, number>>({});
let extraReps = $state<Record<number, number>>({});
let scale = $state<NonNullable<Review['scale']>>('rx');
let stars = $state<number | undefined>();
let sessionRpe = $state<number | undefined>();
let rpe = $state<Record<string, number>>({});
/** Ja/Nein je Angebot (Schlüssel der Übungszeile) und je 1RM-Hinweis (Übung). */
let offerSaid = $state<Record<string, boolean>>({});
let hintSaid = $state<Record<string, boolean>>({});
let moreOpen = $state(false);
let fun = $state<number | undefined>();
let stimulus = $state<number | undefined>();
let flow = $state<number | undefined>();
let again = $state<'yes' | 'no' | undefined>();
let note = $state('');

// —— Abgeleitet ——
const lib = $derived(new Map(library.exercises.map((e) => [e.id, e])));
const bodyweight = $derived(equipment.bodyweight?.kg);
const items = $derived(rateItems(workout, lib, bodyweight));
const loc = $derived(equipment.location(workout.place));

function loadsFor(it: RateItem): number[] | undefined {
  const ex = lib.get(it.exerciseId);
  if (loc && ex && followsBody(ex)) return signedLoads(loc, it.load, extrasOf(ex)).filter((x) => totalOf(ex, x, bodyweight) !== undefined);
  const g = loc && ex ? gearFor(loc, ex) : undefined;
  return g && loc ? loadsOf(g, loc, ex?.equipmentCount ?? 1) : undefined;
}
// Ohne Ausstattung am Ort nur bei der Langhantel ein fester Schritt (B-027).
const stepFor = (it: RateItem) => (lib.get(it.exerciseId)?.equipment === 'barbell' ? BARBELL_STEP_KG : undefined);
const offers = $derived(
  new Map(
    items.flatMap((it): [string, Offer][] => {
      const ist = rpe[it.key];
      const o = ist === undefined ? undefined : offerFor(it, verdictOf(ist, it.targetRpe), loadsFor(it), stepFor(it));
      return o ? [[it.key, o]] : [];
    }),
  ),
);
const hints = $derived(e1rmHints(items, { rpe }, lib, bodyweight));
const results = $derived<ModuleResult[]>(view.results.map((r) => ({ ...r, rounds: rounds[r.moduleIndex] ?? r.rounds })));

// Erst die bestätigten Gewichte und 1RM in die Bibliothek; scheitert das, bleibt die Seite offen
// mit Meldung und nichts steht im Verlauf (B-030). Während des Speicherns ist die Taste gesperrt.
let saving = $state(false);
let error = $state('');

async function save() {
  if (stars === undefined || saving) return;
  const review: Review = {
    stars,
    scale,
    rpe: { ...rpe },
    extraReps: Object.fromEntries(Object.entries(extraReps).filter(([, v]) => v > 0)),
    ...(sessionRpe !== undefined ? { sessionRpe } : {}),
    ...(fun !== undefined ? { fun } : {}),
    ...(stimulus !== undefined ? { stimulus } : {}),
    ...(flow !== undefined ? { flow } : {}),
    ...(again !== undefined ? { again: again === 'yes' } : {}),
    ...(note.trim() ? { note: note.trim().slice(0, 1000) } : {}),
  };
  const taken = [...offers].filter(([k]) => offerSaid[k] === true).map(([, o]) => o);
  const takenHints = hints.filter((h) => hintSaid[h.exerciseId] === true);
  const ids = new Set([...taken.map((o) => o.exerciseId), ...takenHints.map((h) => h.exerciseId)]);
  const date = todayIso(new Date(now()));
  const updates = [...ids].flatMap((id) => {
    const ex = lib.get(id);
    return ex
      ? [
          withAccepted(
            ex,
            taken,
            takenHints.find((h) => h.exerciseId === id),
            date,
            bodyweight,
          ),
        ]
      : [];
  });
  saving = true;
  try {
    await Promise.all(updates.map((ex) => library.save(ex)));
  } catch (e) {
    console.error('Übung ließ sich nicht speichern:', e);
    error = `${EX.saveError} ${String(e)}`;
    saving = false;
    return;
  }
  onsave({ results, review });
}

const nameOf = (h: E1rmHint) => lib.get(h.exerciseId)?.name ?? '';
const isBody = (id: string) => {
  const ex = lib.get(id);
  return !!ex && followsBody(ex);
};
/** Gewicht bzw. Zusatz in der Schreibweise der App: „62,5 kg“, „BW + 12,5 kg“, „BW“. */
const lastOf = (o: Offer, v: number) => (isBody(o.exerciseId) ? (kgLabel(loadOfExtra(v)) ?? '') : kg(v));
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

<main class="results with-actionbar">
  <h1>{T.done}</h1>
  <p class="sub">{workout.name} · Brutto {time(view.workoutMs)}</p>

  {#each view.results as r (r.moduleIndex)}
    {@const m = workout.modules[r.moduleIndex]}
    <!-- Pausen-Module haben kein Ergebnis. -->
    {#if m && m.format.kind !== 'rest'}
      <section class="card">
        <div class="head"><h2>{moduleHeading(m)}</h2><span>{DA.fromTimer}</span></div>
        {#if isAmrap(r.moduleIndex)}
          {@const n = rounds[r.moduleIndex] ?? r.rounds}
          {@const x = extraReps[r.moduleIndex] ?? 0}
          <div class="two">
            <div class="count" role="group" aria-label={T.rounds}>
              <span class="ctl">
                <button class="pm" aria-label="{T.rounds} weniger" disabled={n <= 0} onclick={() => (rounds[r.moduleIndex] = n - 1)}>−</button>
                <output class="big">{num(n)}</output>
                <button class="pm" aria-label="{T.rounds} mehr" onclick={() => (rounds[r.moduleIndex] = n + 1)}>+</button>
              </span>
              <small>{T.rounds}{#if r.skipped}{` · ${T.endedEarly}`}{/if}</small>
            </div>
            <div class="count" role="group" aria-label={DA.extraReps}>
              <span class="ctl">
                <button class="pm" aria-label="Wdh weniger" disabled={x <= 0} onclick={() => (extraReps[r.moduleIndex] = x - 1)}>−</button>
                <output class="big">{num(x)}</output>
                <button class="pm" aria-label="Wdh mehr" disabled={x >= 9999} onclick={() => (extraReps[r.moduleIndex] = x + 1)}>+</button>
              </span>
              <small>{DA.extraReps}</small>
            </div>
          </div>
        {:else}
          <p class="value">
            {time(r.endMs - r.startMs)}{#if r.capped}<span class="note"> · {T.capped}</span>{:else if r.skipped}<span class="note"> · {T.endedEarly}</span>{/if}
          </p>
          {#if r.splitsMs.length > 1}
            <p class="splits">
              {#each r.splitsMs as s, i (i)}<span>{time(s - (r.splitsMs[i - 1] ?? 0))}</span>{/each}
            </p>
          {/if}
        {/if}
      </section>
    {/if}
  {/each}

  <section class="card row">
    <span class="label">{DA.scale}</span>
    <Segmented label={DA.scale} options={DA.scales} value={scale} onchange={(v) => (scale = v)} />
  </section>

  <section class="card">
    <div class="head"><h3>{DA.how}</h3><span>{DA.starsRequired}</span></div>
    <Stars label={DA.stars} value={stars} big onchange={(v) => (stars = v)} />
    <h4>{DA.sessionRpe}</h4>
    <RpeCells label={DA.sessionRpe} value={sessionRpe} onchange={(v) => (sessionRpe = v)} />
  </section>

  {#if items.length}
    <section class="card">
      <h3>{DA.weights}</h3>
      <p class="hint">{DA.weightsHint}</p>
      {#each items as it (it.key)}
        {@const ist = rpe[it.key]}
        {@const v = ist === undefined ? undefined : verdictOf(ist, it.targetRpe)}
        {@const o = offers.get(it.key)}
        <div class="ex">
          <div class="ex-head">
            <span class="name">{it.name} <span class="kg">{kgLabel(it.load)}</span></span>
            <span class="verdict" class:open={v === undefined}>{v ? DA.verdict[v] : DA.verdict.open}</span>
          </div>
          <p class="hint">{DA.target(RANGE_LABEL[it.range], it.targetRpe)}</p>
          <RpeCells label="RPE {it.name}" value={ist} target={it.targetRpe} onchange={(x) => (rpe[it.key] = x)} />
          {#if v && v !== 'ok' && !o}
            <p class="hint">{noOffer(it, v === 'light')}</p>
          {:else if o}
            <div class="offer">
              <strong>{o.direction === 'up' ? DA.offerUp(it.name) : DA.offerDown(it.name)}</strong>
              <span class="hint">{DA.offerLine(RANGE_LABEL[o.range], lastOf(o, o.from), lastOf(o, o.to))}</span>
              {#if offerSaid[it.key] === undefined}
                <div class="yn">
                  <button class="pill solid" onclick={() => (offerSaid[it.key] = true)}>{DA.yes}</button>
                  <button class="pill plain" onclick={() => (offerSaid[it.key] = false)}>{DA.no}</button>
                </div>
              {:else}
                <div class="said">
                  <span>{offerSaid[it.key] ? DA.takenYes : DA.takenNo}</span>
                  <button class="link" onclick={() => delete offerSaid[it.key]}>{DA.change}</button>
                </div>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
    </section>
  {/if}

  {#each hints as h (h.exerciseId)}
    <section class="card">
      <div class="head"><h3>{DA.e1rm(nameOf(h))}</h3><span>{DA.e1rmFrom(h.reps, h.rpe)}</span></div>
      <p class="e1rm"><span class="big">{kg(h.to)}</span> <span class="hint">{todayOf(h)}{DA.e1rmBefore(h.from)}</span></p>
      {#if hintSaid[h.exerciseId] === undefined}
        <div class="yn">
          <button class="pill soft" onclick={() => (hintSaid[h.exerciseId] = true)}>{DA.accept}</button>
          <button class="pill outline" onclick={() => (hintSaid[h.exerciseId] = false)}>{DA.reject}</button>
        </div>
      {:else}
        <div class="said">
          <span>{hintSaid[h.exerciseId] ? DA.takenYes : DA.takenNo}</span>
          <button class="link" onclick={() => delete hintSaid[h.exerciseId]}>{DA.change}</button>
        </div>
      {/if}
      <p class="hint">{DA.weightsStay}</p>
    </section>
  {/each}

  <section class="card">
    <button class="more" aria-expanded={moreOpen} onclick={() => (moreOpen = !moreOpen)}>
      <h3>{DA.more}</h3><span class="hint">{DA.moreSub} {moreOpen ? '▴' : '▾'}</span>
    </button>
    {#if moreOpen}
      <div class="rate"><span>{DA.fun}</span><Stars label={DA.fun} value={fun} onchange={(v) => (fun = v)} /></div>
      <div class="rate"><span>{DA.stimulus}</span><Stars label={DA.stimulus} value={stimulus} onchange={(v) => (stimulus = v)} /></div>
      <div class="rate"><span>{DA.flow}</span><Stars label={DA.flow} value={flow} onchange={(v) => (flow = v)} /></div>
      <div class="rate"><span>{DA.again}</span><Segmented label={DA.again} options={DA.againOptions} value={again} onchange={(v) => (again = v)} /></div>
      <label class="note-field"><span>{DA.note}</span><textarea maxlength="1000" placeholder={DA.notePlaceholder} bind:value={note}></textarea></label>
    {/if}
  </section>

  {#if onundo && undoOpen}
    <button class="undo" onclick={onundo}>{T.undoLast}</button>
  {/if}
  {#if stars === undefined}<p class="hint center">{DA.needStars}</p>{/if}
  {#if error}<p class="error center" role="alert">{error}</p>{/if}
  <footer class="actionbar">
    <button class="pill outline" onclick={ondiscard}>{T.discard}</button>
    <button class="pill solid" disabled={stars === undefined || saving} onclick={save}>{T.keep}</button>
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
  h1 {
    margin: 0;
    font-size: 30px;
    font-weight: 800;
  }
  h2,
  h4 {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 800;
  }
  .sub,
  .hint {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .sub {
    font-size: 14px;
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
  .row {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
  }
  .label {
    font-size: 14px;
    font-weight: 700;
  }
  .two {
    display: flex;
    gap: 8px;
  }
  .count {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
  }
  .count small {
    font-size: 13px;
    color: var(--ink2);
  }
  .ctl {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .pm {
    position: relative;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    background: var(--chip);
    font-size: 18px;
    font-weight: 800;
  }
  .pm::after {
    content: "";
    position: absolute;
    inset: -8px;
  }
  .big {
    font-size: 40px;
    font-weight: 800;
    font-stretch: 75%;
    min-width: 44px;
    text-align: center;
    line-height: 1;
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
    margin: 0;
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
    font-weight: 800;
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
  .offer {
    background: var(--acc-soft);
    border-radius: 18px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .offer strong {
    font-size: 16px;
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
  .plain {
    background: var(--surf);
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
  .more {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    min-height: 32px;
    padding: 0;
    text-align: left;
  }
  .rate {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    font-weight: 700;
  }
  .note-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  textarea {
    min-height: 72px;
    border: 0;
    border-radius: 16px;
    background: var(--chip);
    padding: 12px 14px;
    font: inherit;
    font-size: 16px;
    color: var(--ink);
    resize: vertical;
  }
  .undo {
    min-height: 48px;
    font-size: 14px;
    color: var(--ink2);
    text-decoration: underline;
  }
  button:disabled {
    opacity: 0.45;
  }
</style>
