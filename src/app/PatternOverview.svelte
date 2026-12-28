<script lang="ts">
import { missing, type PatternProgress, reached } from '../core/calendar/progress';
import type { PatternFamily } from '../core/library/exercise';
import { CAL, FAMILY_LABEL, PAUSE } from '../i18n/de';
import PatternBar from './PatternBar.svelte';
import Icon from './ui/Icon.svelte';

// Kurze Übersicht der Woche (E-203): je Muster nur, was noch zu tun ist. In der Woche führt ein Feld in den Fortschritt.
interface Props {
  rows: readonly PatternProgress[];
  onopen?: (f: PatternFamily) => void;
}
let { rows, onopen }: Props = $props();
const scale = $derived(Math.max(1, ...rows.map((r) => r.done + r.planned)));

function todo(r: PatternProgress): string {
  if (missing(r)) return CAL.missing(missing(r));
  if (r.goal?.reps && r.amount.reps < r.goal.reps) return CAL.repsOf(r.amount.reps, r.goal.reps);
  return r.planned ? CAL.plusPlanned(r.planned) : '';
}
</script>

<div class="grid">
  {#each rows as r (r.family)}
    {#if onopen}<button class="cell" onclick={() => onopen(r.family)}>{@render content(r)}</button>
    {:else}<div class="cell">{@render content(r)}</div>{/if}
  {/each}
</div>

{#snippet content(r: PatternProgress)}
  <span class="top">
    <Icon name={r.family} />
    <b>{FAMILY_LABEL[r.family]}</b>
    <span class={['todo', { open: missing(r) > 0 }]}>
      {#if r.paused}<Icon name="pause" size={16} />{PAUSE.paused}{:else}{todo(r)}{/if}
      {#if reached(r)}<Icon name="check" size={16} /><span class="sr">{CAL.reached}</span>{/if}
    </span>
  </span>
  <PatternBar thin done={r.done} planned={r.planned} goal={r.goal?.units ?? 0} {scale} />
{/snippet}

<style>
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0 20px;
  }
  .cell {
    min-width: 0;
    min-height: 48px;
    padding: 6px 0;
    text-align: left;
    color: var(--ink);
  }
  /* Passt ein langes Wdh-Ziel nicht neben den Namen, rutscht es darunter (B-134). */
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 6px;
    margin-bottom: 6px;
    font-size: 14px;
    white-space: nowrap;
  }
  b {
    font-weight: 750;
  }
  .todo {
    display: flex;
    align-items: center;
    gap: 2px;
    margin-left: auto;
    font-size: 12px;
    color: var(--ink2);
  }
  .todo.open {
    font-size: 13px;
    font-weight: 800;
    color: var(--ink);
  }
</style>
