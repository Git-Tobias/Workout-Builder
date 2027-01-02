<script lang="ts" module>
import type { GoalKey, Share } from '../core/calendar/goal-table';
import type { WeekGoals } from '../core/calendar/goals';
import type { PatternFamily } from '../core/library/exercise';

export interface Column {
  /** Montag. */
  readonly week: string;
  readonly goals: WeekGoals;
  /** Gemacht und geplant je Zeile. */
  readonly shares: ReadonlyMap<GoalKey, Share>;
  readonly paused: readonly PatternFamily[];
  readonly name: { readonly meso?: string; readonly micro?: string };
  /** Muster, die mit den Einheiten der Woche nicht aufgehen. */
  readonly tooMany: readonly PatternFamily[];
}
</script>

<script lang="ts">
import { isoWeek } from '../core/calendar/dates';
import { filled, goalIn, isPattern } from '../core/calendar/goal-table';
import { PATTERN_FAMILIES } from '../core/library/exercise';
import { CAL, GOALS, num, shortDate } from '../i18n/de';
import PatternBar from './PatternBar.svelte';
import Icon from './ui/Icon.svelte';

// Wochen als Spalten, Ziele als Zeilen (E-325). Antippen wählt nur aus, geändert wird in der Eingabe darunter.
interface Props {
  columns: readonly Column[];
  bands: readonly { readonly name: string | undefined; readonly weeks: readonly string[] }[];
  chosen: (c: Column, k: GoalKey) => boolean;
  key: GoalKey | 'all' | undefined;
  week: string | undefined;
  /** Erster Montag des gewählten Mesozyklus. */
  block: string | undefined;
  thisWeek: string;
  onpick: (key: GoalKey | 'all' | undefined, week: string | undefined) => void;
  onblock: (start: string | undefined) => void;
}
let { columns, bands, chosen, key, week, block, thisWeek, onpick, onblock }: Props = $props();
const rowOn = (k: GoalKey | 'all') => key === k && !week;

const NONE: Share = { done: 0, planned: 0 };
/** Ab fünf Feldern wären sie zu schmal; dann ist der Balken in der ganzen Zeile durchgehend, damit die Wochen vergleichbar bleiben. */
const MANY = 4;
/** Höhe des Balkens der höchsten Minuten. */
const TALL_PX = 40;
const highest = $derived(Math.max(...columns.map((c) => goalIn(c.goals, 'minutes'))));
</script>

<section class="card" style:--n={columns.length}>
  {#if bands.some((b) => b.name)}
    <div class="line bands">
      {#each bands as b (b.weeks[0])}
        {#if b.name}<button class="band" style:grid-column="span {b.weeks.length}" aria-pressed={block === b.weeks[0]} onclick={() => onblock(b.weeks[0])}><span>{b.name}</span></button>
        {:else}<span></span>{/if}
      {/each}
    </div>
  {/if}
  <div class="line heads">
    {#each columns as c (c.week)}
      <button class={['head', { now: c.week === thisWeek }]} aria-pressed={!key && week === c.week} aria-current={c.week === thisWeek ? 'date' : undefined} onclick={() => onpick(undefined, c.week)}
        ><b>{CAL.kw(isoWeek(c.week).week)}</b>{' '}<small>{c.name.micro ?? shortDate(c.week)}</small></button
      >
    {/each}
  </div>
  {@render row('units')}
  {@render row('minutes')}
  <button class="all" aria-pressed={rowOn('all')} onclick={() => onpick('all', undefined)}><b>{GOALS.patterns}</b>{' '}<span>{GOALS.pickAll}</span></button>
  {#each PATTERN_FAMILIES as f (f)}{@render row(f)}{/each}
</section>

{#snippet row(k: GoalKey)}
  {const solid = $derived(columns.some((c) => goalIn(c.goals, k) > MANY))}
  <div class="line">
    <button class="name" aria-pressed={rowOn(k)} onclick={() => onpick(k, undefined)}>{#if isPattern(k)}<Icon name={k} />{/if}{GOALS.row(k)}</button>
    {#each columns as c (c.week)}
      {const kw = $derived(isoWeek(c.week).week)}
      {const v = $derived(goalIn(c.goals, k))}
      {const reps = $derived(isPattern(k) ? c.goals.patterns[k]?.reps : undefined)}
      {const share = $derived(c.shares.get(k) ?? NONE)}
      {const on = $derived(chosen(c, k))}
      {#if isPattern(k) && c.paused.includes(k)}
        <button class={['cell blank', { on }]} aria-label={GOALS.pausedCell(k, kw)} aria-pressed={key === k && week === c.week} onclick={() => onpick(k, c.week)}><Icon name="pause" size={16} /></button>
      {:else}
        <button class={['cell', { on, blank: !v, tall: v && k === 'minutes' }]} aria-label={GOALS.cell(k, kw, v, reps, share)} aria-pressed={key === k && week === c.week} onclick={() => onpick(k, c.week)}
          >{#if isPattern(k) && c.tooMany.includes(k)}<span class="over">{num(v)}</span>{:else}{v ? num(v) : '–'}{/if}{#if v}{@render state(k, v, filled(v, share), solid)}{/if}{#if reps}{' '}<small>{GOALS.repsOf(reps)}</small>{/if}</button
        >
      {/if}
    {/each}
  </div>
{/snippet}

{#snippet state(k: GoalKey, goal: number, { done, planned }: Share, solid: boolean)}
  {#if k === 'minutes'}
    <span class="column" style:height="{Math.round((goal / highest) * TALL_PX)}px" aria-hidden="true">
      {#if done}<i class="done" style:flex-grow={done}></i>{/if}
      {#if planned}<i class="planned" style:flex-grow={planned}></i>{/if}
      {#if goal > done + planned}<i class="open" style:flex-grow={goal - done - planned}></i>{/if}
    </span>
  {:else}
    <span class="bar"><PatternBar thin {solid} {done} {planned} {goal} scale={goal} /></span>
  {/if}
{/snippet}

<style>
  .card {
    padding: 12px;
    display: flex;
    flex-direction: column;
  }
  .line {
    display: grid;
    grid-template-columns: 84px repeat(var(--n), minmax(0, 1fr));
  }
  .bands,
  .heads {
    padding-left: 84px;
    grid-template-columns: repeat(var(--n), minmax(0, 1fr));
  }
  button {
    /* Frei vom Kopf der Tabelle und von der Eingabe, auch mit der Tastatur (GoalEntry setzt --below). */
    scroll-margin: 56px 0 var(--below);
    min-width: 0;
    min-height: 48px;
    padding: 0;
    border-radius: var(--r-inner);
    color: var(--ink);
  }
  [aria-pressed="true"]:not(.band),
  .on {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  /* Sichtbar 32 px, Tippfläche 48 px. */
  .band {
    padding: 0 1px;
  }
  /* Beim Scrollen bleibt zu sehen, welche Woche eine Spalte ist. */
  .heads {
    position: sticky;
    top: var(--head);
    z-index: 1;
    background: var(--surf);
  }
  .band span {
    display: block;
    padding: 0 4px;
    border-radius: 999px;
    background: var(--chip);
    font-size: 13px;
    line-height: 32px;
    font-weight: 750;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .band[aria-pressed="true"] span {
    background: var(--acc);
    color: var(--on-acc);
  }
  .head {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    padding: 0 3px;
  }
  .head b {
    font-size: 14px;
    font-weight: 750;
  }
  .head small,
  .cell small {
    max-width: 100%;
    font-size: 12px;
    line-height: 14px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  [aria-pressed="true"] small,
  .on small {
    color: inherit;
  }
  .now {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  .name {
    display: flex;
    align-items: center;
    gap: 6px;
    padding-left: 4px;
    font-size: 14px;
    font-weight: 700;
    text-align: left;
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    /* Die Zahlen einer Zeile stehen auf einer Höhe, auch wenn darunter noch Wdh stehen. */
    padding: 7px 0 5px;
    font-size: 16px;
    line-height: 20px;
    font-weight: 750;
  }
  .blank {
    justify-content: center;
    font-weight: 400;
    color: var(--ink2);
  }
  /* Eine gewählte Zeile ist ein Streifen: rund nur an seinen Enden. */
  .cell.on:has(+ .on) {
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }
  .on + .on,
  .name[aria-pressed="true"] + .on {
    border-start-start-radius: 0;
    border-end-start-radius: 0;
  }
  .name:has(+ .on) {
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }
  /* Eine ganze Woche oder alle Muster sind eine Fläche: auch zwischen den Zeilen keine runden Ecken. */
  .line:has(+ .line .on) :is(.on, .head[aria-pressed="true"]) {
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  .line:has(.on, .head[aria-pressed="true"]) + .line .on,
  .all[aria-pressed="true"] + .line .on {
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }
  .all[aria-pressed="true"] {
    border-end-end-radius: 0;
  }
  /* Geht nicht auf: dieselbe Bronze wie der Hinweis unter der Tabelle, der es erklärt (P-24). */
  .over {
    padding: 0 12px;
    border-radius: 999px;
    background: var(--warn-bg);
    color: var(--warn-fg);
  }
  .bar {
    width: 44px;
    margin: 2px 0 1px;
  }
  .tall {
    justify-content: flex-end;
  }
  .column {
    display: flex;
    flex-direction: column-reverse;
    width: 32px;
    /* Platz für alle drei Teile mit ihrer Mindesthöhe. */
    min-height: 12px;
    border-radius: 6px;
    background: var(--chip);
    box-shadow: inset 0 0 0 1px var(--line2);
    overflow: hidden;
  }
  /* Auch ein kleiner Teil bleibt zu sehen: Voll sieht nur aus, was erreicht ist (B-334). */
  .column i {
    flex: 1 1 0;
    min-height: 3px;
  }
  .done {
    background: var(--acc);
  }
  /* Niedriger sähe der Rand gefüllt aus. */
  .column .planned {
    min-height: 6px;
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  .all {
    margin-top: 8px;
    padding: 0 4px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 14px;
    font-weight: 750;
  }
  .all b {
    font-size: 16px;
    font-weight: 750;
  }
  .all span {
    padding-right: 4px;
    color: var(--acc-ink);
  }
  @media (min-width: 1100px) {
    .card {
      padding: 16px;
    }
    .line {
      grid-template-columns: 200px repeat(var(--n), minmax(0, 1fr));
    }
    .bands,
    .heads {
      padding-left: 200px;
      grid-template-columns: repeat(var(--n), minmax(0, 1fr));
    }
  }
</style>
