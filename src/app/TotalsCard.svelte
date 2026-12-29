<script lang="ts">
import { isoWeek } from '../core/calendar/dates';
import { type PeriodSets, sumOf } from '../core/calendar/sets';
import { RANGES } from '../core/rules/ranges';
import { CAL, num, PROG } from '../i18n/de';
import LoadHelp from './help/LoadHelp.svelte';
import RangesHelp from './help/RangesHelp.svelte';
import { averageOf, type Measure, progressView, volumeOf, volumesOf, weekSetsOf } from './progress.svelte';
import Icon from './ui/Icon.svelte';
import { radios } from './ui/radios';
import WeekChart, { hasBars, MIN_WEEKS, type WeekBar } from './WeekChart.svelte';
import WeekLine from './WeekLine.svelte';

// Gesamtwerte im Fortschritt (E-324): vier Zahlen des Zeitraums als Tasten, darunter die gewählte je Woche.
interface Props {
  date: string;
  span: number;
  /** „Woche 50 bis 53“. */
  period: string;
  sets: PeriodSets;
}
let { date, span, period, sets }: Props = $props();

interface Total {
  readonly id: Measure;
  readonly label: string;
  readonly value: string;
  readonly goal?: number | undefined;
  readonly reached?: boolean;
}

const n = $derived(Math.max(MIN_WEEKS, span));
const measure = $derived(progressView.measure);
const volume = $derived(volumeOf(date, span));
const setsDone = $derived(sumOf(sets.total));
const totals = $derived.by((): Total[] => {
  const { done, goal, load, unrated } = volume;
  const against = (value: number, target: number | undefined) => ({
    value: num(value),
    goal: target,
    reached: !!target && value >= target,
  });
  return [
    { id: 'units', label: CAL.units(goal.units ?? done.units), ...against(done.units, goal.units) },
    { id: 'minutes', label: CAL.minutes, ...against(done.minutes, goal.minutes) },
    // Hat kein Workout eine Gesamt-RPE, ist die Belastung unbekannt, nicht 0.
    { id: 'load', label: PROG.load, value: unrated && !load ? '–' : num(load) },
    { id: 'sets', label: PROG.setsWord(setsDone), value: num(setsDone) },
  ];
});

const weekSets = $derived(measure === 'sets' ? weekSetsOf(date, n) : []);
/** Was in den Zahlen nicht steckt: Geplantes, immer getrennt (P-16), und Workouts ohne RPE. */
const besides = (planned: number, unrated: number): string[] => [
  ...(planned ? [measure === 'units' ? CAL.plusPlanned(planned) : CAL.aboutPlanned(planned)] : []),
  ...(measure === 'load' && unrated ? [PROG.unrated(unrated)] : []),
];
const bars = $derived.by((): WeekBar[] =>
  volumesOf(date, n).map((w, i) => {
    const own = weekSets[i];
    const base = { start: w.start, inSpan: i >= n - span };
    const units = PROG.units(w.units);
    if (measure === 'sets') {
      const count = own ? sumOf(own.total) : 0;
      return {
        ...base,
        parts: RANGES.map((r) => own?.total[r] ?? 0),
        mark: !!w.units && !count,
        facts: w.units ? `${PROG.setCount(count)} · ${units}` : PROG.none,
      };
    }
    const value = {
      units: [units],
      minutes: [PROG.minutes(w.minutes), units],
      load: [...(w.unrated < w.units ? [PROG.loadIs(w.load)] : []), units],
    }[measure];
    const planned = w.planned[measure];
    return {
      ...base,
      parts: [w[measure]],
      planned,
      mark: measure === 'load' && !!w.unrated,
      facts: [...(w.units ? value : planned ? [] : [PROG.none]), ...besides(planned, w.unrated)].join(' · '),
    };
  }),
);
const average = $derived(measure === 'minutes' || measure === 'load' ? averageOf(date, measure) : undefined);
const week = $derived(bars.findIndex((b) => b.start === progressView.week));
const chosen = $derived(bars[week]);
const shownSets = $derived(chosen ? weekSets[week] : sets);
const notes = $derived(measure === 'sets' ? PROG.setCount(setsDone) : besides(volume.planned[measure], volume.unrated).join(' · '));
/** Wofür der Punkt steht: Ein Workout ohne eingetragene Runden hatte vielleicht Gewicht, das weiß niemand. */
const mark = $derived.by(() => {
  if (measure !== 'sets') return PROG.withoutRpe;
  const marked = weekSets.filter((_, i) => bars[i]?.mark);
  return PROG.without(
    ...(marked.some((w) => !w.missing) ? [PROG.noWeight] : []),
    ...(marked.some((w) => w.missing) ? [PROG.unknownSets] : []),
  );
});
const empty = $derived(measure === 'load' ? PROG.noLoad : measure === 'sets' ? PROG.noSetsIn(n) : PROG.noWeeks(n));
</script>

{#snippet help()}{#if measure === 'load'}<LoadHelp />{:else if measure === 'sets'}<RangesHelp />{/if}{/snippet}

<section class="card">
  <h2 class="sr">{PROG.totals}</h2>
  <div class="totals" role="radiogroup" aria-label={PROG.shows} {@attach radios}>
    {#each totals as t (t.id)}
      <button role="radio" aria-checked={measure === t.id} onclick={() => (progressView.measure = t.id)}>
        <strong
          >{t.value}{#if t.goal}<small>/{num(t.goal)}</small>{/if}{#if t.reached}<Icon name="check" size={16} /><span class="sr">{CAL.reached}</span>{/if}</strong
        >
        <span>{t.label}</span>
      </button>
    {/each}
  </div>
  {#if hasBars(bars)}
    <WeekChart label={PROG.pickWeek} {bars} ranges={measure === 'sets'} {average} {mark} chosen={chosen?.start} onpick={(w) => (progressView.week = w)} />
  {:else}<p class="none">{empty}</p>{/if}
  {#if chosen || notes || measure === 'load'}
    <WeekLine
      title={chosen ? CAL.title(isoWeek(chosen.start).week) : period}
      facts={chosen?.facts ?? notes}
      sets={measure === 'sets' ? shownSets?.total : undefined}
      missing={measure === 'sets' ? shownSets?.missing : 0}
      onclear={chosen && (() => (progressView.week = undefined))}
      {help}
    />
  {/if}
</section>

<style>
  .totals {
    display: grid;
    /* So breit wie der Inhalt, der Rest gleich verteilt: „1.353/1.440“ braucht mehr Platz als „85“. */
    grid-template-columns: repeat(4, auto);
    gap: 2px;
    padding: 4px;
    margin-bottom: 12px;
    border-radius: 20px;
    background: var(--chip);
  }
  button {
    min-width: 0;
    min-height: 48px;
    padding: 4px 2px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    border-radius: 16px;
    color: var(--ink2);
  }
  strong {
    font-size: 18px;
    line-height: 22px;
    font-weight: 800;
    color: var(--ink);
    white-space: nowrap;
  }
  strong :global(svg) {
    vertical-align: -2px;
  }
  small {
    font-size: 12px;
    line-height: 1;
    font-weight: 700;
  }
  span {
    font-size: 12px;
    line-height: 15px;
    font-weight: 650;
  }
  [aria-checked="true"] {
    background: var(--surf);
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12);
  }
  [aria-checked="true"] > span {
    font-weight: 800;
    color: var(--ink);
  }
</style>
