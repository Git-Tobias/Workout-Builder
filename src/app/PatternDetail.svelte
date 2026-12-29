<script lang="ts">
import { isoWeek } from '../core/calendar/dates';
import { chartUnit, inUnit, type PatternProgress } from '../core/calendar/progress';
import { type ByRange, sumOf } from '../core/calendar/sets';
import { loadOf } from '../core/calendar/volume';
import { type DayItem, dateOf } from '../core/calendar/week';
import { amountLabel, CAL, doneAmountLabel, ED, FAMILY_LABEL, HL, PATTERN_LABEL, PROG, shortDate } from '../i18n/de';
import { patternLoadsOf, progressView, weeksOf } from './progress.svelte';
import RangeSets from './RangeSets.svelte';
import { router } from './router.svelte';
import Segmented from './ui/Segmented.svelte';
import WeekChart, { MIN_WEEKS } from './WeekChart.svelte';

// Aufgeklapptes Muster im Fortschritt (E-203): Sätze je Bereich (E-321), Menge je Woche, Push und Pull nach Richtung, die Workouts dahinter.
interface Props {
  row: PatternProgress;
  date: string;
  span: number;
  /** Sätze mit Gewicht dieses Musters (E-321). */
  sets: ByRange;
}
let { row, date, span, sets }: Props = $props();

const FIRST = 3;

const n = $derived(Math.max(MIN_WEEKS, span));
const weeks = $derived(weeksOf(row.family, date, n));
const unit = $derived(chartUnit(weeks));
const loads = $derived(patternLoadsOf(row.family, date, n));
const anyLoad = $derived(loads.some(Boolean));
/** Nur eins von beiden da: keine Wahl. */
const byLoad = $derived(anyLoad && (!unit || progressView.patternMeasure === 'load'));
const bars = $derived(
  weeks.map((w, i) => ({
    week: isoWeek(w.start).week,
    inSpan: i >= n - span,
    values: byLoad ? [loads[i] ?? 0] : unit ? w.amounts.map((a) => inUnit(a, unit)) : [],
  })),
);
const shown = $derived(progressView.allWorkouts ? row.items : row.items.slice(0, FIRST));

const id = (it: DayItem) => (it.kind === 'done' ? it.entry.id : it.plan.id);
function open(it: DayItem) {
  if (it.kind === 'done') router.go({ tab: 'kalender', view: 'ergebnis', id: it.entry.id });
  else router.go({ tab: 'start', view: 'briefing', id: it.plan.id });
}
</script>

<div class="more">
  {#if sumOf(sets)}<div class="split"><RangeSets {sets} /></div>{/if}
  {#if unit && anyLoad}
    <Segmented
      label={PROG.each}
      options={[{ value: 'amount', label: PROG.chartUnit[unit] }, { value: 'load', label: PROG.load }]}
      value={progressView.patternMeasure}
      onchange={(m) => (progressView.patternMeasure = m)}
    />
  {/if}
  {#if byLoad}
    <h3>{PROG.loadPerWeek}</h3>
    <WeekChart {bars} />
    <p class="none hint">{PROG.patternLoadHint(FAMILY_LABEL[row.family])}</p>
  {:else if unit}
    <h3>{PROG.perWeek[unit]}</h3>
    <WeekChart {bars} />
  {:else if !row.items.length}
    <p class="none">{PROG.noWeeks(n)}</p>
  {/if}

  {#if row.parts.length && row.items.length}
    <ul class="parts">
      {#each row.parts as p, k (p.pattern)}
        <li>
          <i class={{ second: k === 1 }} aria-hidden="true"></i>
          <b>{PATTERN_LABEL[p.pattern]}</b>
          <span>{PROG.units(p.done)}{p.planned ? `, ${CAL.plusPlanned(p.planned)}` : ''}</span>
          <strong>{p.done ? doneAmountLabel(p.amount) : amountLabel(p.amount)}</strong>
        </li>
      {/each}
    </ul>
  {/if}

  {#if row.items.length}
    <h3>{PROG.workouts}</h3>
    <div class="workouts">
      {#each shown as x (id(x.item))}
        <button onclick={() => open(x.item)}>
          <b>{x.item.workout.name || ED.untitled}</b>
          <small>{PROG.workoutSub(shortDate(dateOf(x.item)), x.item.kind === 'done' ? loadOf(x.item.entry) : undefined)}</small>
          <span class="amount">{x.item.kind === 'done' ? doneAmountLabel(x.amount) : CAL.planned}</span>
        </button>
      {/each}
    </div>
    {#if shown.length < row.items.length}<button class="all" onclick={() => (progressView.allWorkouts = true)}>{HL.showAll(row.items.length)}</button>{/if}
  {/if}
</div>

<style>
  .more {
    --chart-bg: var(--bg);
    display: flex;
    flex-direction: column;
    margin-bottom: 12px;
    padding: 12px;
    border-radius: var(--r-inner);
    background: var(--bg);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  i {
    background: var(--acc);
  }
  i.second {
    background: var(--acc-2);
  }
  .parts {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 10px;
  }
  .parts li {
    display: grid;
    grid-template-columns: 12px 52px 1fr auto;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--ink2);
  }
  .parts i {
    height: 12px;
    border-radius: 4px;
  }
  .parts b,
  .parts strong {
    font-size: 14px;
    font-weight: 750;
    color: var(--ink);
    white-space: nowrap;
  }
  .split {
    margin-bottom: 14px;
  }
  h3:not(:first-child) {
    margin-top: 14px;
  }
  .workouts button {
    width: 100%;
    min-height: 48px;
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    column-gap: 10px;
    padding: 4px 0;
    text-align: left;
    color: var(--ink);
  }
  .workouts button + button {
    border-top: 1px solid var(--line);
  }
  .workouts b {
    font-size: 14px;
    font-weight: 750;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .amount {
    font-size: 13px;
    color: var(--ink2);
  }
  .amount {
    grid-area: 1 / 2 / 3 / 3;
    font-weight: 700;
    white-space: nowrap;
  }
  .hint {
    margin-top: 8px;
  }
  .all {
    min-height: 48px;
    margin-bottom: -12px;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
  }
</style>
