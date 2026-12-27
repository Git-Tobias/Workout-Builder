<script lang="ts">
import type { Snippet } from 'svelte';
import type { ModuleResult } from '../core/timer/engine';
import type { Workout } from '../core/timer/model';
import { canSetTime } from '../core/workout/history';
import type { ReviewDraft } from '../core/workout/review';
import { DA } from '../i18n/de';
import DoneCard from './DoneCard.svelte';
import RpeHelp from './help/RpeHelp.svelte';
import Icon from './ui/Icon.svelte';
import RpeCells from './ui/RpeCells.svelte';
import Segmented from './ui/Segmented.svelte';
import Stars from './ui/Stars.svelte';

// Eingaben zu einem gemachten Workout, gemeinsam für „Danach“ (E-145) und „Bearbeiten“ im Verlauf (E-180):
// Ergebnis je Modul, Sterne (Pflicht), Gesamt-RPE, dazwischen die Lasten, dann „Mehr bewerten“.
interface Props {
  workout: Workout;
  results: readonly ModuleResult[];
  draft: ReviewDraft;
  /** Karten zwischen Gesamt-RPE und „Mehr bewerten“. */
  weights?: Snippet;
  /** „Mehr bewerten“ gleich offen, wenn dort schon etwas steht. */
  open?: boolean;
  /** Ohne Timer nachgetragen (E-215): Gesamt-RPE steht oben bei den Minuten, die Sterne sind freiwillig. */
  logged?: boolean;
}
let { workout, results, draft = $bindable(), weights, open = false, logged = false }: Props = $props();

// Nur der Anfangswert zählt, danach entscheidet der Tipp.
// svelte-ignore state_referenced_locally
let moreOpen = $state(open);
</script>

{#each results as r (r.moduleIndex)}
  {const m = $derived(workout.modules[r.moduleIndex])}
  <!-- Pausen-Module haben kein Ergebnis. -->
  {#if m && m.format.kind !== 'rest'}<DoneCard module={m} result={r} place={workout.place} {logged} timed={canSetTime(workout, r.moduleIndex)} bind:draft />{/if}
{/each}

{#if !logged}
<section class="card">
  <div class="head"><h2>{DA.how}</h2>{#if draft.stars}<b class="word">{DA.starWord[draft.stars - 1]}</b>{:else}<span>{DA.starsRequired}</span>{/if}</div>
  <Stars label={DA.stars} value={draft.stars} big onchange={(v) => (draft.stars = v)} />
  <div class="titled"><h3>{DA.sessionRpe}</h3><RpeHelp of="session" /></div>
  <RpeCells label={DA.sessionRpe} value={draft.sessionRpe} onchange={(v) => (draft.sessionRpe = v)} />
</section>
{/if}

{@render weights?.()}

<section class="card">
  <button class="more" aria-expanded={moreOpen} onclick={() => (moreOpen = !moreOpen)}>
    <h2>{DA.rateMore}</h2><span class="hint">{logged ? DA.moreSubLogged : DA.moreSub}<Icon name={moreOpen ? 'up' : 'down'} size={16} /></span>
  </button>
  {#if moreOpen}
    {#if logged}<div class="rate"><span>{DA.stars}</span><Stars label={DA.stars} value={draft.stars} onchange={(v) => (draft.stars = v)} /></div>{/if}
    <div class="rate"><span>{DA.fun}</span><Stars label={DA.fun} value={draft.fun} onchange={(v) => (draft.fun = v)} /></div>
    <div class="rate"><span>{DA.stimulus}</span><Stars label={DA.stimulus} value={draft.stimulus} onchange={(v) => (draft.stimulus = v)} /></div>
    <div class="rate"><span>{DA.flow}</span><Stars label={DA.flow} value={draft.flow} onchange={(v) => (draft.flow = v)} /></div>
    <div class="rate"><span>{DA.again}</span><Segmented label={DA.again} options={DA.againOptions} value={draft.again} onchange={(v) => (draft.again = v)} /></div>
    <label class="note-field"><span>{DA.note}</span><textarea class="box" maxlength="1000" placeholder={DA.notePlaceholder} bind:value={draft.note}></textarea></label>
  {/if}
</section>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  h3 {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  h2 {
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
  .more h2 {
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
    font-weight: 500;
    line-height: 1.4;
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
