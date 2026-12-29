<script lang="ts">
import { isoWeek } from '../core/calendar/dates';
import { chartUnits, inUnit, type PatternProgress } from '../core/calendar/progress';
import { type ByRange, sumOf } from '../core/calendar/sets';
import { loadOf } from '../core/calendar/volume';
import { type DayItem, dateOf } from '../core/calendar/week';
import { RANGES } from '../core/rules/ranges';
import { amountLabel, CAL, doneAmountLabel, ED, FAMILY_LABEL, HL, PATTERN_LABEL, PROG, shortDate } from '../i18n/de';
import { type PatternMeasure, progressView, weekSetsOf, weeksOf } from './progress.svelte';
import { router } from './router.svelte';
import Segmented from './ui/Segmented.svelte';
import WeekChart, { hasBars, MIN_WEEKS, type WeekBar } from './WeekChart.svelte';
import WeekLine from './WeekLine.svelte';

// Aufgeklapptes Muster im Fortschritt (E-203, E-324): je Woche, Push und Pull nach Richtung, die Workouts dahinter.
interface Props {
  row: PatternProgress;
  date: string;
  span: number;
  /** „Woche 50 bis 53“. */
  period: string;
  /** Sätze mit Gewicht dieses Musters im Zeitraum (E-321). */
  sets: ByRange;
}
let { row, date, span, period, sets }: Props = $props();

const FIRST = 3;

const n = $derived(Math.max(MIN_WEEKS, span));
const weeks = $derived(weeksOf(row.family, date, n));
const weekSets = $derived(weekSetsOf(date, n));
/** Alles, was es in diesen Wochen gibt; sonst verschwiege das Diagramm Training (B-325). */
const options = $derived<{ value: PatternMeasure; label: string }[]>([
  ...(weekSets.some((w) => sumOf(w.families[row.family])) ? [{ value: 'sets' as const, label: PROG.setsWord(2) }] : []),
  ...chartUnits(weeks).map((u) => ({ value: u, label: PROG.chartUnit[u] })),
  ...(weeks.some((w) => w.load) ? [{ value: 'load' as const, label: PROG.load }] : []),
]);
const measure = $derived((options.find((o) => o.value === progressView.patternMeasure) ?? options[0])?.value);
const bars = $derived(
  weeks.map((w, i): WeekBar => {
    const own = weekSets[i]?.families[row.family];
    const count = own ? sumOf(own) : 0;
    const units = PROG.units(w.units);
    const of = {
      sets: { parts: RANGES.map((r) => own?.[r] ?? 0), missing: !count, says: [PROG.setCount(count), units] },
      load: {
        parts: [w.load],
        missing: w.unrated > 0,
        says: [...(w.unrated < w.units ? [PROG.loadIs(w.load)] : []), units, ...(w.unrated ? [PROG.unrated(w.unrated)] : [])],
      },
    };
    const value = measure && measure !== 'sets' && measure !== 'load' ? inUnit(w.amount, measure) : 0;
    const { parts, missing, says } =
      measure === 'sets' || measure === 'load'
        ? of[measure]
        : { parts: [value], missing: !value, says: [doneAmountLabel(w.amount), units] };
    return {
      start: w.start,
      inSpan: i >= n - span,
      parts,
      mark: !!w.units && missing,
      facts: w.units ? says.join(' · ') : PROG.none,
    };
  }),
);
const week = $derived(bars.findIndex((b) => b.start === progressView.patternWeek));
const chosen = $derived(bars[week]);
const mark = $derived.by(() => {
  if (measure === 'load') return PROG.withoutRpe;
  if (measure !== 'sets') return measure ? PROG.without(PROG.noUnit[measure]) : '';
  const marked = weekSets.filter((_, i) => bars[i]?.mark);
  return PROG.without(
    ...(marked.some((w) => !w.unknown.has(row.family)) ? [PROG.noWeight] : []),
    ...(marked.some((w) => w.unknown.has(row.family)) ? [PROG.unknownSets] : []),
  );
});
const shown = $derived(progressView.allWorkouts ? row.items : row.items.slice(0, FIRST));

const id = (it: DayItem) => (it.kind === 'done' ? it.entry.id : it.plan.id);
function open(it: DayItem) {
  if (it.kind === 'done') router.go({ tab: 'kalender', view: 'ergebnis', id: it.entry.id });
  else router.go({ tab: 'start', view: 'briefing', id: it.plan.id });
}
</script>

<div class="more">
  {#if measure && hasBars(bars)}
    <div class="head">
      <h3>{options.length > 1 ? PROG.each : PROG.only(options[0]?.label ?? '')}</h3>
      {#if options.length > 1}
        <Segmented label={PROG.only(FAMILY_LABEL[row.family])} {options} value={measure} onchange={(m) => (progressView.patternMeasure = m)} />
      {/if}
    </div>
    <WeekChart
      label={PROG.pickWeekOf(FAMILY_LABEL[row.family])}
      {bars}
      ranges={measure === 'sets'}
      {mark}
      chosen={chosen?.start}
      onpick={(w) => (progressView.patternWeek = w)}
    />
    {#if measure === 'sets' || chosen}
      <WeekLine
        title={chosen ? CAL.title(isoWeek(chosen.start).week) : period}
        facts={chosen?.facts ?? PROG.setCount(sumOf(sets))}
        sets={measure === 'sets' ? (chosen ? weekSets[week]?.families[row.family] : sets) : undefined}
        onclear={chosen && (() => (progressView.patternWeek = undefined))}
      />
    {/if}
    {#if measure === 'load'}<p class="none hint">{PROG.patternLoadHint(FAMILY_LABEL[row.family])}</p>{/if}
  {:else if !row.items.length}
    <p class="none">{PROG.noWeeks(n)}</p>
  {/if}

  {#if row.parts.length && row.items.length}
    <ul class="parts">
      {#each row.parts as p (p.pattern)}
        <li>
          <b>{PATTERN_LABEL[p.pattern]}</b>
          <span>{p.done ? PROG.inUnits(p.done) : PROG.none}{p.planned ? `, ${CAL.plusPlanned(p.planned)}` : ''}</span>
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
    --chart-span: var(--surf);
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
  /* Passen alle fünf Tasten nicht neben den Titel, stehen sie darunter. */
  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 4px 8px;
    margin-bottom: 8px;
  }
  .parts {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 14px;
  }
  .parts li {
    display: grid;
    grid-template-columns: 52px 1fr auto;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--ink2);
  }
  .parts b,
  .parts strong {
    font-size: 14px;
    font-weight: 750;
    color: var(--ink);
    white-space: nowrap;
  }
  .more > h3:not(:first-child) {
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
    grid-area: 1 / 2 / 3 / 3;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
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
