<script lang="ts">
import type { Snippet } from 'svelte';
import { lapsOf, type ModuleResult } from '../core/timer/engine';
import { formatClock } from '../core/timer/format';
import type { Workout } from '../core/timer/model';
import type { ReviewDraft } from '../core/workout/review';
import { DA, MEASURE_LABEL, moduleHead, num, T } from '../i18n/de';
import Icon from './ui/Icon.svelte';
import RpeCells from './ui/RpeCells.svelte';
import Segmented from './ui/Segmented.svelte';
import Stars from './ui/Stars.svelte';
import StepButton from './ui/StepButton.svelte';

// Eingaben zu einem gemachten Workout, gemeinsam für „Danach“ (E-145) und „Bearbeiten“ im Verlauf (E-180):
// Ergebnis je Modul, Sterne (Pflicht), Gesamt-RPE, dazwischen die Lasten, dann „Mehr bewerten“.
interface Props {
  workout: Workout;
  results: readonly ModuleResult[];
  draft: ReviewDraft;
  /** Karten zwischen Gesamt-RPE und „Mehr bewerten“. */
  weights: Snippet;
  /** „Mehr bewerten“ gleich offen, wenn dort schon etwas steht. */
  open?: boolean;
}
let { workout, results, draft = $bindable(), weights, open = false }: Props = $props();

// Nur der Anfangswert zählt, danach entscheidet der Tipp.
// svelte-ignore state_referenced_locally
let moreOpen = $state(open);
const time = (ms: number) => formatClock(ms, false);
const isAmrap = (i: number) => {
  const k = workout.modules[i]?.format.kind;
  return k === 'amrap' || k === 'amrapUntilCap';
};
</script>

{#each results as r (r.moduleIndex)}
  {@const m = workout.modules[r.moduleIndex]}
  <!-- Pausen-Module haben kein Ergebnis. -->
  {#if m && m.format.kind !== 'rest'}
    <section class="card">
      <div class="head"><h2>{moduleHead(m)}</h2><span>{DA.fromTimer}</span></div>
      {#if isAmrap(r.moduleIndex)}
        {@const n = draft.rounds[r.moduleIndex] ?? r.rounds}
        {@const x = draft.extraReps[r.moduleIndex] ?? 0}
        <div class="two">
          <div class="count" role="group" aria-label={T.rounds}>
            <span class="ctl">
              <StepButton label={T.rounds} dir="less" disabled={n <= 0} onclick={() => (draft.rounds[r.moduleIndex] = n - 1)} />
              <output class="big">{num(n)}</output>
              <StepButton label={T.rounds} dir="more" onclick={() => (draft.rounds[r.moduleIndex] = n + 1)} />
            </span>
            <small>{T.rounds}{#if r.skipped}{` · ${T.endedEarly}`}{/if}</small>
          </div>
          <div class="count" role="group" aria-label={DA.extraReps}>
            <span class="ctl">
              <StepButton label={MEASURE_LABEL.reps} dir="less" disabled={x <= 0} onclick={() => (draft.extraReps[r.moduleIndex] = x - 1)} />
              <output class="big">{num(x)}</output>
              <StepButton label={MEASURE_LABEL.reps} dir="more" disabled={x >= 9999} onclick={() => (draft.extraReps[r.moduleIndex] = x + 1)} />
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
            {#each lapsOf(r) as lap, i (i)}<span>{time(lap)}</span>{/each}
          </p>
        {/if}
      {/if}
    </section>
  {/if}
{/each}

<section class="card row">
  <span class="label">{DA.scale}</span>
  <Segmented label={DA.scale} options={DA.scales} value={draft.scale} onchange={(v) => (draft.scale = v)} />
</section>

<section class="card">
  <div class="head"><h3>{DA.how}</h3>{#if draft.stars}<b class="word">{DA.starWord[draft.stars - 1]}</b>{:else}<span>{DA.starsRequired}</span>{/if}</div>
  <Stars label={DA.stars} value={draft.stars} big onchange={(v) => (draft.stars = v)} />
  <h4>{DA.sessionRpe}</h4>
  <RpeCells label={DA.sessionRpe} value={draft.sessionRpe} onchange={(v) => (draft.sessionRpe = v)} />
</section>

{@render weights()}

<section class="card">
  <button class="more" aria-expanded={moreOpen} onclick={() => (moreOpen = !moreOpen)}>
    <h3>{DA.more}</h3><span class="hint">{DA.moreSub}<Icon name={moreOpen ? 'up' : 'down'} size={16} /></span>
  </button>
  {#if moreOpen}
    <div class="rate"><span>{DA.fun}</span><Stars label={DA.fun} value={draft.fun} onchange={(v) => (draft.fun = v)} /></div>
    <div class="rate"><span>{DA.stimulus}</span><Stars label={DA.stimulus} value={draft.stimulus} onchange={(v) => (draft.stimulus = v)} /></div>
    <div class="rate"><span>{DA.flow}</span><Stars label={DA.flow} value={draft.flow} onchange={(v) => (draft.flow = v)} /></div>
    <div class="rate"><span>{DA.again}</span><Segmented label={DA.again} options={DA.againOptions} value={draft.again} onchange={(v) => (draft.again = v)} /></div>
    <label class="note-field"><span>{DA.note}</span><textarea maxlength="1000" placeholder={DA.notePlaceholder} bind:value={draft.note}></textarea></label>
  {/if}
</section>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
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
  .word {
    font-size: 14px;
    font-weight: 750;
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
  .more h3 {
    white-space: nowrap;
  }
  .more {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    min-height: 48px;
    margin: -8px 0;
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
    border-radius: var(--r-inner);
    background: var(--chip);
    padding: 12px 14px;
    font: inherit;
    font-size: 16px;
    font-weight: 500;
    line-height: 1.4;
    color: var(--ink);
    resize: vertical;
  }
  .hint {
    display: flex;
    align-items: center;
    gap: 4px;
    text-align: right;
    font-size: 13px;
    color: var(--ink2);
  }
</style>
