<script lang="ts">
import { type PatternProgress, reached } from '../core/calendar/progress';
import { type ByRange, sumOf } from '../core/calendar/sets';
import { CAL, doneAmountLabel, FAMILY_LABEL, num, PAUSE, PROG } from '../i18n/de';
import PatternBar from './PatternBar.svelte';
import RangeBar from './RangeBar.svelte';
import Icon from './ui/Icon.svelte';

// Zeile eines Musters im Fortschritt (E-203, E-324): nach Einheiten oder, mit `sets`, nach Sätzen je Bereich.
interface Props {
  row: PatternProgress;
  open: boolean;
  /** Menge der Zeile, ohne Training „zuletzt vor 3 Tagen“. */
  amount: (r: PatternProgress) => string;
  /** Dieselben Worte ohne Training, wo sonst der Balken steht. */
  idle: string;
  /** Der längste Balken aller Zeilen, in Einheiten bzw. Sätzen. */
  scale: number;
  solid: boolean;
  sets: ByRange | undefined;
  /** In einem Workout fehlen Runden und Wdh dieses Musters. */
  unknown: boolean;
  onclick: () => void;
}
let { row, open, amount, idle, scale, solid, sets, unknown, onclick }: Props = $props();
const count = $derived(sets ? sumOf(sets) : 0);
const goal = $derived(row.goal?.units ?? 0);
const units = $derived(goal ? CAL.soll(row.done, goal) : num(row.done));
</script>

{#snippet check()}{#if reached(row)}<Icon name="check" size={16} /><span class="sr">{CAL.reached}</span>{/if}{/snippet}

<button aria-expanded={open} {onclick}>
  <Icon name={row.family} />
  <span class="text">
    <span class={['top', { sets }]}>
      <b>{FAMILY_LABEL[row.family]}</b>
      {#if !sets}
        <PatternBar done={row.done} planned={row.planned} {goal} {scale} {solid} even />
        <span class="number">
          {units}
          {@render check()}
          {#if row.planned}<span class="sr">{CAL.plusPlanned(row.planned)}</span>{/if}
        </span>
      {:else if count}
        <span aria-hidden="true" style:width="{(count / scale) * 100}%"><RangeBar {sets} /></span>
        <span class="number"><span aria-hidden="true">{num(count)}</span><span class="sr">{PROG.rangesSpoken(sets)}</span></span>
      {:else}
        <span class="instead">{!row.done ? idle : unknown ? PROG.unknownSets : PROG.noWeight}</span>
        <span class="number zero" aria-hidden="true">0</span>
      {/if}
    </span>
    {#if sets}
      <small>
        {#if row.paused}<span>{PAUSE.paused} ·</span>{/if}
        <span>{units} {CAL.units(goal || row.done)}{@render check()}{row.done || row.goal?.reps ? ' ·' : ''}</span>
        {#if row.done || row.goal?.reps}<span>{doneAmountLabel(row.amount, row.goal?.reps)}</span>{/if}
      </small>
    {:else}<small>{amount(row)}</small>{/if}
  </span>
  <Icon name={open ? 'up' : 'down'} size={16} />
</button>

<style>
  button {
    width: 100%;
    min-height: 60px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 0;
    text-align: left;
    color: var(--ink);
  }
  button > :global(svg) {
    flex: none;
  }
  button > :global(svg:last-child) {
    color: var(--ink2);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .top {
    display: grid;
    grid-template-columns: 56px 1fr 60px;
    align-items: center;
    gap: 8px;
  }
  .top.sets {
    grid-template-columns: 56px 1fr 32px;
  }
  b {
    font-size: 16px;
    font-weight: 750;
  }
  .instead {
    font-size: 13px;
    color: var(--ink2);
  }
  .number {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 2px;
    font-size: 14px;
    font-weight: 800;
  }
  .zero {
    font-weight: 500;
    color: var(--ink2);
  }
  small {
    display: flex;
    flex-wrap: wrap;
    column-gap: 4px;
  }
  small > span {
    display: inline-flex;
    align-items: center;
    white-space: pre;
  }
  small :global(svg) {
    margin-left: 2px;
  }
</style>
