<script lang="ts">
import { roundCount } from '../core/timer/dose';
import { lapsOf, type ModuleResult } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Module } from '../core/timer/model';
import { type DoneEntry, doneEntries, roundReps } from '../core/workout/balance';
import { AMOUNT_STEP } from '../core/workout/edit';
import { workedOf } from '../core/workout/history';
import { adjustKey, type ReviewDraft } from '../core/workout/review';
import { amountOf, DA, LIB, MEASURE_LABEL, moduleHead, num, sidedName, T } from '../i18n/de';
import DoneList from './DoneList.svelte';
import { library } from './library.svelte';
import Sheet from './ui/Sheet.svelte';
import StepButton from './ui/StepButton.svelte';
import Stepper from './ui/Stepper.svelte';

// Ergebnis eines Moduls in „Danach“ und beim Bearbeiten: Runden bzw. Zeit aus dem Timer und was je Übung geschafft ist, beides
// anpassbar (E-205). Wer alles geschafft hat, tippt nichts an.
interface Props {
  module: Module;
  result: ModuleResult;
  draft: ReviewDraft;
}
let { module: m, result: r, draft = $bindable() }: Props = $props();

const MAX = 9999;

let open = $state(false);
const lib = $derived(new Map(library.exercises.map((e) => [e.id, e])));
const i = $derived(r.moduleIndex);
/** Fehlt bei AMRAP, dort zählt jede Runde. */
const all = $derived(roundCount(m));
const worked = $derived(workedOf(m, r, draft));
const rows = $derived(doneEntries(m, lib, worked));
const perRound = $derived(roundReps(m, worked.rounds + 1, lib, worked.guess));
const extra = $derived(worked.extraReps ?? 0);
/** Nach Cap oder vorzeitigem Ende stehen die Runden gleich auf der Karte. */
const early = $derived(r.capped || r.skipped);
const time = (ms: number) => formatClock(ms, false);

function setRounds(n: number) {
  draft.rounds[i] = n;
  // Die angefangene Runde ist jetzt eine andere.
  if (all !== undefined && (draft.extraReps[i] ?? 0) > roundReps(m, n + 1, lib, worked.guess)) draft.extraReps[i] = 0;
}
const setExtra = (n: number) => (draft.extraReps[i] = n);
const setDone = (d: DoneEntry, n: number) => (draft.adjust[adjustKey(i, d.entry.id)] = n - d.full);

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
  <div class="head"><h2>{moduleHead(m)}</h2><span>{DA.fromTimer}</span></div>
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
  {:else}
    <p class="value">
      {time(r.endMs - r.startMs)}{#if r.capped}<span class="note"> · {T.capped}</span>{:else if r.skipped}<span class="note"> · {T.endedEarly}</span>{/if}
    </p>
    {#if r.splitsMs.length > 1}
      <p class="splits">
        {#each lapsOf(r) as lap, k (k)}<span>{time(lap)}</span>{/each}
      </p>
    {/if}
    {#if early}<div class="lines">{@render roundLines(all)}</div>{/if}
  {/if}
  {#if rows.length}
    <button class="done" aria-haspopup="dialog" onclick={() => (open = true)}>
      <DoneList {rows} />
      <span class="go">{DA.adjust}</span>
    </button>
  {/if}
</section>

{#if open}
  <Sheet title={DA.done} onclose={() => (open = false)}>
    <div class="lines">
      {#if all !== undefined && all > 1 && !early}{@render roundLines(all)}{/if}
      {#each rows as d (d.entry.id)}
        <Stepper label={sidedName(d.entry)} unit={hint(d)} value={d.done} step={AMOUNT_STEP[d.entry.measure]} min={0} max={Math.max(99_999, d.full)} onchange={(n) => setDone(d, n)} />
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
