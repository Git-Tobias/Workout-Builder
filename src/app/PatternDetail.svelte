<script lang="ts">
import { isoWeek } from '../core/calendar/dates';
import { chartUnit, inUnit, type PatternProgress } from '../core/calendar/progress';
import { type DayItem, dateOf } from '../core/calendar/week';
import { amountLabel, CAL, ED, HL, PATTERN_LABEL, PROG, shortDate } from '../i18n/de';
import { progressView, weeksOf } from './progress.svelte';
import { router } from './router.svelte';

// Aufgeklapptes Muster im Fortschritt (E-203): Menge je Woche, Push und Pull nach Richtung, die Workouts dahinter.
interface Props {
  row: PatternProgress;
  date: string;
  span: number;
}
let { row, date, span }: Props = $props();

const FIRST = 3;
const MIN_WEEKS = 8;
const HEIGHT = 84;

const n = $derived(Math.max(MIN_WEEKS, span));
const weeks = $derived(weeksOf(row.family, date, n));
const unit = $derived(chartUnit(weeks));
const bars = $derived.by(() => {
  if (!unit) return [];
  return weeks.map((w, i) => {
    const values = w.amounts.map((a) => inUnit(a, unit));
    const sum = values.reduce((a, b) => a + b, 0);
    return { week: isoWeek(w.start).week, inSpan: i >= n - span, values, sum, label: sum ? PROG.value(sum) : '' };
  });
});
const max = $derived(Math.max(0, ...bars.map((b) => b.sum)));
/** Passen nicht alle Zahlen über ihre Spalten, bleibt die der höchsten Woche. */
const crowded = $derived(bars.some((b) => b.label.length > (n > MIN_WEEKS ? 3 : 5)));
const top = $derived(bars.findLastIndex((b) => b.sum === max));
const shown = $derived(progressView.allWorkouts ? row.items : row.items.slice(0, FIRST));

const id = (it: DayItem) => (it.kind === 'done' ? it.entry.id : it.plan.id);
function open(it: DayItem) {
  if (it.kind === 'done') router.go({ tab: 'kalender', view: 'ergebnis', id: it.entry.id });
  else router.go({ tab: 'start', view: 'briefing', id: it.plan.id });
}
</script>

<div class="more">
  {#if unit}
    <h3>{PROG.perWeek[unit]}</h3>
    <ol class={['chart', { many: n > MIN_WEEKS }]} style:grid-template-columns="repeat({n}, 1fr)">
      {#each bars as b, i (i)}
        <li class={{ in: b.inSpan }}>
          <span class="sr">{PROG.weekValue(b.week, PROG.value(b.sum))}</span>
          <span class="value" aria-hidden="true">{crowded && i !== top ? '' : b.label}</span>
          <span class="stack" aria-hidden="true">
            {#each b.values as v, k (k)}{#if v}<i class={{ second: k === 1 }} style:height="{(v / max) * HEIGHT}px"></i>{/if}{/each}
          </span>
          <span class="week" aria-hidden="true">{b.week}</span>
        </li>
      {/each}
    </ol>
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
          <strong>{amountLabel(p.amount)}</strong>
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
          <small>{shortDate(dateOf(x.item))}</small>
          <span class="amount">{x.item.kind === 'done' ? amountLabel(x.amount) : CAL.planned}</span>
        </button>
      {/each}
    </div>
    {#if shown.length < row.items.length}<button class="all" onclick={() => (progressView.allWorkouts = true)}>{HL.showAll(row.items.length)}</button>{/if}
  {/if}
</div>

<style>
  .more {
    display: flex;
    flex-direction: column;
    margin-bottom: 12px;
    padding: 12px;
    border-radius: var(--r-inner);
    background: var(--bg);
  }
  h3 {
    margin: 0;
    font-size: 14px;
    font-weight: 750;
  }
  ol,
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .chart {
    display: grid;
    align-items: end;
    gap: 6px;
    margin-top: 6px;
  }
  .chart.many {
    gap: 4px;
  }
  .chart li {
    min-width: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    font-weight: 650;
    color: var(--ink2);
    white-space: nowrap;
  }
  .chart .in {
    font-weight: 800;
    color: var(--ink);
  }
  /* H unten, V darüber. */
  .stack {
    width: 100%;
    max-width: 28px;
    display: flex;
    flex-direction: column-reverse;
    gap: 2px;
    border-bottom: 1px solid var(--line2);
  }
  i {
    flex: none;
    background: var(--acc);
  }
  .stack i {
    min-height: 2px;
  }
  .stack i:last-child {
    border-radius: 4px 4px 0 0;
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
  .chart + h3,
  .parts + h3 {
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
  small,
  .amount,
  .none {
    font-size: 13px;
    color: var(--ink2);
  }
  .amount {
    grid-area: 1 / 2 / 3 / 3;
    font-weight: 700;
    white-space: nowrap;
  }
  .none {
    margin: 0;
  }
  .all {
    min-height: 48px;
    margin-bottom: -12px;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
  }
</style>
