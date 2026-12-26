<script lang="ts">
import { signedLoads } from '../core/equipment/extra';
import { extrasOf, followsBody, hasWeights, MAX_KG } from '../core/library/exercise';
import { roundCount } from '../core/timer/dose';
import { lapsOf, type ModuleResult } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Module } from '../core/timer/model';
import { adjustTo, type DoneEntry, doneEntries, roundReps } from '../core/workout/balance';
import { loadOfExtra } from '../core/workout/body';
import { AMOUNT_STEP } from '../core/workout/edit';
import { measuredMs, ownRounds, workedOf } from '../core/workout/history';
import { adjustKey, MAX_TIME_MS, offerLoads, type ReviewDraft } from '../core/workout/review';
import { comparedToPlan, signedKg } from '../core/workout/used-load';
import { amountOf, DA, doneName, kgLabel, LIB, MEASURE_LABEL, moduleHead, num, sidedName, T } from '../i18n/de';
import DoneList from './DoneList.svelte';
import { equipment } from './equipment.svelte';
import { library } from './library.svelte';
import Parts from './ui/Parts.svelte';
import Sheet from './ui/Sheet.svelte';
import StepButton from './ui/StepButton.svelte';
import Stepper from './ui/Stepper.svelte';

// Ergebnis eines Moduls in „Danach“ und beim Bearbeiten: Runden bzw. Zeit aus dem Timer und was je Übung geschafft ist, alles
// anpassbar (E-205, E-257), dazu das Gewicht, das es wirklich war (E-213). Wer alles geschafft hat, tippt nichts an.
interface Props {
  module: Module;
  result: ModuleResult;
  /** Ort des Workouts: Seine Gewichte sind die Stufen für −/+. */
  place: string | undefined;
  draft: ReviewDraft;
  /** Ohne Timer nachgetragen (E-215): keine Zeiten, AMRAP-Runden geschätzt, bis man sie einträgt. */
  logged?: boolean;
  /** Zeit des Moduls lässt sich eintragen (E-257). */
  timed: boolean;
}
let { module: m, result: r, place, draft = $bindable(), logged = false, timed }: Props = $props();

const MAX = 9999;

let open = $state(false);
const lib = $derived(library.byId);
const i = $derived(r.moduleIndex);
/** Fehlt bei AMRAP, dort zählt jede Runde. */
const all = $derived(roundCount(m));
const worked = $derived(workedOf(m, r, draft));
const rows = $derived(doneEntries(m, lib, worked));
const perRound = $derived(roundReps(m, worked.rounds + 1, lib, worked.guess));
const extra = $derived(worked.extraReps ?? 0);
/** Selbst eingetragene Zeit. */
const own = $derived(draft.times[i]);
/** Nach Cap oder vorzeitigem Ende stehen die Runden gleich auf der Karte. */
const early = $derived((r.capped || r.skipped) && own === undefined);
const time = (ms: number) => formatClock(ms, false);
/** Zeit im offenen Blatt: Auf dem Weg zu 0:45 stehen Minuten und Sekunden kurz auf 0, das ist noch keine Rücknahme. */
let typed = $state<number | undefined>();
/** Ganze Sekunden, wie sie dastehen; ohne Timer und ohne Eintrag keine. */
const seconds = $derived(typed ?? (own === undefined && logged ? undefined : Math.floor((own ?? measuredMs(r)) / 1000)));
const minutes = $derived(seconds === undefined ? undefined : Math.floor(seconds / 60));
const maxSec = $derived((m.format.kind === 'forTime' && m.format.capSec) || MAX_TIME_MS / 1000);

function show() {
  typed = undefined;
  open = true;
}

/** Zum Abbruch eingetragene Runden: Wer seine Zeit zurücknimmt, bekommt sie wieder. */
let stopped: { rounds: number | undefined; extraReps: number | undefined } | undefined;
function setStopped(to: typeof stopped) {
  for (const key of ['rounds', 'extraReps'] as const) {
    const v = to?.[key];
    if (v === undefined) delete draft[key][i];
    else draft[key][i] = v;
  }
}

function setTime(sec: number) {
  const next = Math.min(sec, maxSec);
  typed = next;
  // 0:00 und die Zeit aus dem Timer heißen: nichts eingetragen.
  if (next <= 0 || (!logged && next === Math.floor(measuredMs(r) / 1000))) {
    delete draft.times[i];
    if (stopped) setStopped(stopped);
    stopped = undefined;
    return;
  }
  // Fertig geworden: Was zum Abbruch eingetragen war, gilt nicht mehr.
  if (early) {
    stopped = { rounds: draft.rounds[i], extraReps: draft.extraReps[i] };
    setStopped(undefined);
  }
  draft.times[i] = next * 1000;
}

function setRounds(n: number) {
  draft.rounds[i] = n;
  // Die angefangene Runde ist jetzt eine andere.
  if (all !== undefined && (draft.extraReps[i] ?? 0) > roundReps(m, n + 1, lib, worked.guess)) draft.extraReps[i] = 0;
}
function setExtra(n: number) {
  draft.extraReps[i] = n;
  // Wer die angefangene Runde einträgt, kennt auch die vollen.
  if (logged) draft.rounds[i] ??= worked.rounds;
}
const setDone = (d: DoneEntry, n: number) => (draft.adjust[adjustKey(i, d.entry.id)] = adjustTo(d, n));

/** Ohne Ort oder Equipment, wie im Editor. */
const KG_STEP = 2.5;
const loc = $derived(equipment.location(place));

/** Zeile für das Gewicht bzw. den Zusatz einer Übung; undefined, wenn es dort nichts einzustellen gibt. */
function loadRow({ entry, load }: DoneEntry): { body: boolean; plan: number | undefined; stops: number[] } | undefined {
  const ex = entry.exerciseId ? lib.get(entry.exerciseId) : undefined;
  const plan = signedKg(entry.load);
  const now = signedKg(load);
  const kind = load?.kind ?? 'external';
  // Was es war, sagt die Last im Ergebnis; die Übung von heute kann gelöscht oder umgestellt sein (B-167).
  const body = ex && now === undefined ? followsBody(ex) : kind !== 'external';
  if (body) {
    const stops = ex && loc ? signedLoads(loc, entry.load, extrasOf(ex)) : [];
    const can = loc ? stops.length > 1 : !!ex && extrasOf(ex).length > 0;
    return plan || now || can ? { body, plan: plan ?? 0, stops: stops.length > 1 ? stops : [] } : undefined;
  }
  if (plan === undefined && now === undefined && !(ex && hasWeights(ex))) return undefined;
  const at = (ex && hasWeights(ex) && offerLoads(ex, entry.load ?? {}, loc, undefined)) || [];
  // Ohne geplantes Gewicht führt − wieder zurück auf „nichts“.
  return { body, plan, stops: at.length && plan === undefined ? [0, ...at] : at };
}

function setLoad(d: DoneEntry, body: boolean, plan: number | undefined, v: number) {
  const key = adjustKey(i, d.entry.id);
  if (v === (plan ?? 0)) delete draft.loads[key];
  else draft.loads[key] = body ? loadOfExtra(v) : { kg: v };
}

function loadHint(d: DoneEntry, body: boolean): string {
  if (!body && signedKg(d.entry.load) === undefined) return DA.noPlan;
  const plan = d.entry.load && kgLabel(d.entry.load);
  const by = comparedToPlan(d.entry.load, draft.loads[adjustKey(i, d.entry.id)]);
  if (by) return (by < 0 ? DA.lighter : DA.heavier)(plan ?? kgLabel(loadOfExtra(0)) ?? '');
  return DA.asPlanned((d.entry.load?.count ?? 1) > 1 ? (plan ?? '') : '');
}

function compared(d: DoneEntry): string {
  if (d.guessed) return DA.guessed;
  const by = amountOf(d.entry.measure, Math.abs(d.done - d.full));
  if (d.done === d.full) return all !== undefined && worked.rounds >= all ? DA.allDone : DA.fromRounds;
  return d.done < d.full ? DA.less(by) : DA.more(by);
}
/** Wdh sind der Normalfall; jede andere Einheit steht dabei. */
const hint = (d: DoneEntry) => (d.entry.measure === 'reps' ? compared(d) : `${MEASURE_LABEL[d.entry.measure]} · ${compared(d)}`);
</script>

<section class="card">
  <div class="head"><h2><Parts text={moduleHead(m)} /></h2>{#if !logged}<span>{own === undefined ? DA.fromTimer : DA.timerSaid(time(measuredMs(r)))}</span>{:else if all === undefined && !ownRounds({ review: draft }, i)}<span>{DA.guessed}</span>{/if}</div>
  {#if all === undefined}
    <div class="two">
      <div class="count" role="group" aria-label={T.rounds}>
        <span class="ctl">
          <StepButton label={T.rounds} dir="less" disabled={worked.rounds <= 0} onclick={() => setRounds(worked.rounds - 1)} />
          <output class="big">{num(worked.rounds)}</output>
          <StepButton label={T.rounds} dir="more" disabled={worked.rounds >= MAX} onclick={() => setRounds(worked.rounds + 1)} />
        </span>
        <small>{T.rounds}{#if r.skipped}{` · ${T.endedEarly}`}{/if}</small>
      </div>
      <div class="count" role="group" aria-label={DA.extraReps}>
        <span class="ctl">
          <StepButton label={MEASURE_LABEL.reps} dir="less" disabled={extra <= 0} onclick={() => setExtra(extra - 1)} />
          <output class="big">{num(extra)}</output>
          <StepButton label={MEASURE_LABEL.reps} dir="more" disabled={extra >= MAX} onclick={() => setExtra(extra + 1)} />
        </span>
        <small>{DA.extraReps}</small>
      </div>
    </div>
  {:else if own !== undefined}
    <p class="value">{time(own)}</p>
  {:else if !logged}
    <p class="value">
      {time(measuredMs(r))}{#if r.capped || r.skipped}<span class="note">{` · ${r.capped ? T.capped : T.endedEarly}`}</span>{/if}
    </p>
    {#if r.splitsMs.length > 1}
      <p class="splits">
        {#each lapsOf(r) as lap, k (k)}<span>{time(lap)}</span>{/each}
      </p>
    {/if}
    {#if early}<div class="lines">{@render roundLines(all)}</div>{/if}
  {/if}
  {#if rows.length || timed}
    <button class="done" aria-haspopup="dialog" onclick={show}>
      <DoneList {rows} />
      <span class="go">{DA.adjust}</span>
    </button>
  {/if}
</section>

{#if open}
  <Sheet title={DA.done} onclose={() => (open = false)}>
    <div class="lines">
      {#if timed}
        <Stepper label={DA.timeMin} value={minutes} step={1} min={0} max={Math.floor(maxSec / 60)} onchange={(n) => setTime(n * 60 + ((seconds ?? 0) % 60))} />
        <Stepper label={DA.timeSec} value={seconds === undefined ? undefined : seconds % 60} step={5} min={0} max={Math.min(59, maxSec - 60 * (minutes ?? 0))} onchange={(n) => setTime(60 * (minutes ?? 0) + n)} />
      {/if}
      {#if all !== undefined && all > 1 && !early}{@render roundLines(all)}{/if}
      {#each rows as d (d.entry.id)}
        {const load = $derived(loadRow(d))}
        <div class="ex">
          <Stepper label={doneName(d.entry)} unit={hint(d)} value={d.done} step={AMOUNT_STEP[d.entry.measure]} min={0} max={Math.max(99_999, d.full)} onchange={(n) => setDone(d, n)} />
          {#if load?.body}
            <Stepper
              label={DA.extra}
              name={DA.extraFor(sidedName(d.entry))}
              unit={loadHint(d, true)}
              value={signedKg(d.load) ?? 0}
              step={KG_STEP}
              min={-MAX_KG}
              max={MAX_KG}
              stops={load.stops}
              format={(v) => kgLabel(loadOfExtra(v)) ?? ''}
              onchange={(v) => setLoad(d, true, load.plan, v)}
            />
          {:else if load}
            <Stepper
              label={DA.weight}
              name={DA.weightOf(sidedName(d.entry))}
              unit={loadHint(d, false)}
              value={signedKg(d.load) ?? 0}
              step={KG_STEP}
              min={load.plan === undefined ? 0 : 0.5}
              max={MAX_KG}
              stops={load.stops}
              onchange={(v) => setLoad(d, false, load.plan, v)}
            />
          {/if}
        </div>
      {/each}
    </div>
    <button class="pill solid" onclick={() => (open = false)}>{LIB.done}</button>
  </Sheet>
{/if}

{#snippet roundLines(n: number)}
  {#if n > 1}<Stepper label={T.rounds} unit={DA.roundsOf(n)} value={worked.rounds} step={1} min={0} max={n} onchange={setRounds} />{/if}
  {#if worked.rounds < n && perRound > 0}
    <Stepper label={DA.extraIn(worked.rounds + 1)} value={extra} step={1} min={0} max={Math.min(MAX, perRound)} onchange={setExtra} />
  {/if}
{/snippet}

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h2 {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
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
    border-radius: var(--r-inner);
    background: var(--chip);
    font-size: 16px;
    font-weight: 800;
  }
  /* Eine Linie zwischen allen Zeilen, wie in den Listen. */
  .lines > :global(* + *) {
    border-top: 1px solid var(--line);
  }
  .lines > :global(*) {
    padding: 8px 0;
  }
  .ex {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .done {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    min-height: 48px;
    margin-bottom: -4px;
    padding: 12px 0 4px;
    border-top: 1px solid var(--line);
    text-align: left;
    color: var(--ink);
  }
  .go {
    flex: none;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
  }
</style>
