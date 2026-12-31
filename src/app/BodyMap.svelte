<script lang="ts">
import { bodyLoad, type Level } from '../core/calendar/body';
import type { PatternProgress } from '../core/calendar/progress';
import { type PeriodSets, setLevel, sumOf } from '../core/calendar/sets';
import type { PatternFamily } from '../core/library/exercise';
import { REGION_FAMILIES, REGIONS, type Region } from '../core/library/region';
import type { Range } from '../core/rules/ranges';
import { BODY, FAMILY_LABEL, PROG } from '../i18n/de';
import { regionsIn } from './counted.svelte';
import BodyFigure from './figure/BodyFigure.svelte';
import { loadDrawing } from './figure/drawing';
import { historyLog } from './history.svelte';
import { problem } from './problems';
import { progressView } from './progress.svelte';
import RangeBar from './RangeBar.svelte';
import RangeKey from './RangeKey.svelte';
import RangeSets from './RangeSets.svelte';
import { settings } from './settings.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';
import { radios } from './ui/radios';

// Figur im Fortschritt (E-291): Farbe je Region nach Arbeitszeit oder nach den Sätzen eines Bereichs (E-321), Antippen zeigt, aus
// welchen Mustern sie kommt.
interface Props {
  rows: readonly PatternProgress[];
  date: string;
  span: number;
  sets: PeriodSets;
  /** Workouts, deren Sätze fehlen, falls es noch nirgends steht. */
  missing: number;
  /** Menge eines Musters wie in der Liste. */
  amount: (r: PatternProgress) => string;
  onopen: (f: PatternFamily) => void;
}
let { rows, date, span, sets, missing, amount, onopen }: Props = $props();

const LEVELS: readonly Level[] = [0, 1, 2, 3];
const loads = $derived(bodyLoad(date, span, historyLog.list, regionsIn(), currentDay.iso));
const range = $derived(progressView.range);
/** Sätze je Woche und Farbe einer Region im gewählten Bereich. */
const inRange = (region: Region, r: Range) => setLevel(sets.regions[region][r], sets.weeks);
const levels = $derived(
  Object.fromEntries(loads.map((l) => [l.region, range ? inRange(l.region, range).level : l.level])) as Record<Region, Level>,
);
const chosen = $derived(loads.find((l) => l.region === progressView.region));
const mine = $derived(chosen && sumOf(sets.regions[chosen.region]) ? sets.regions[chosen.region] : undefined);
const from = $derived(chosen ? rows.filter((r) => REGION_FAMILIES[chosen.region].includes(r.family)) : []);
let focused = $state<Region | undefined>();

const pick = (r: Region) => (progressView.region = progressView.region === r ? undefined : r);
const pickRange = (r: Range) => (progressView.range = progressView.range === r ? undefined : r);
</script>

<div class="body">
  <RangeSets sets={sets.total} {missing} chosen={range} onpick={pickRange} />
  <div class="space">
    {#await loadDrawing(settings.data.figure) then drawing}
      <BodyFigure {drawing} {levels} marked={focused ?? chosen?.region} onpick={pick} />
    {:catch e}
      <p class="error">{problem(BODY.loadError, e)}</p>
    {/await}
  </div>
  <!-- Dieselbe Wahl für Tastatur und Vorleser; zu sehen ist sie als Umrandung in der Figur. -->
  <div class="sr" role="radiogroup" aria-label={BODY.regions} {@attach radios}>
    {#each REGIONS as r (r)}
      <button role="radio" aria-checked={chosen?.region === r} onclick={() => pick(r)} onfocus={(e) => (focused = e.currentTarget.matches(':focus-visible') ? r : undefined)} onblur={() => (focused = undefined)}
        >{BODY.region[r]}: {BODY.level[levels[r]]}</button
      >
    {/each}
  </div>
  <div class="key" aria-hidden="true">
    <p class="legend">
      {#each LEVELS as l (l)}<span><i class="l{l}"></i>{BODY.level[l]}</span>{/each}
    </p>
    <p>{range ? BODY.rangeLegend(range) : BODY.legend}</p>
  </div>
  <div aria-live="polite">
    {#if chosen}
      <section class="more">
        <div class="top"><h3>{BODY.region[chosen.region]}</h3><b>{BODY.level[levels[chosen.region]]}</b></div>
        {#if !range}{#if chosen.sec}<p>{BODY.work(chosen, span)}</p>{/if}
        {:else if mine}<p>{BODY.sets(mine[range], range, inRange(chosen.region, range).perWeek, span)}</p>{/if}
        {#if mine}<div class="split"><RangeBar sets={mine} chosen={range} /><RangeKey sets={mine} chosen={range} /></div>
        {:else}<p>{PROG.noSets}</p>{/if}
        <div class="from">
          {#each from as r (r.family)}
            <button onclick={() => onopen(r.family)}>
              <Icon name={r.family} />
              <b>{FAMILY_LABEL[r.family]}</b>
              <span>{range && mine ? PROG.setsIn(sets.families[r.family][range], range) : amount(r)}</span>
              <Icon name="right" size={16} />
            </button>
          {/each}
        </div>
      </section>
    {/if}
  </div>
</div>

<style>
  .body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-top: 12px;
  }
  /* Platz der Figur, bevor sie da ist: nichts springt. */
  .space {
    width: 100%;
    max-width: 340px;
    aspect-ratio: 1 / 1.01;
    margin: 0 auto;
  }
  .key {
    text-align: center;
  }
  .key p {
    margin: 0;
    font-size: 12px;
    color: var(--ink2);
  }
  .key .legend {
    display: flex;
    justify-content: center;
    gap: 16px;
    margin-bottom: 4px;
  }
  .legend span {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .legend i {
    width: 14px;
    height: 14px;
    border-radius: 4px;
  }
  .l0 {
    background: var(--line2);
  }
  .l1 {
    background: var(--level-1);
  }
  .l2 {
    background: var(--level-2);
  }
  .l3 {
    background: var(--level-3);
  }
  .more {
    padding: 12px;
    border-radius: var(--r-inner);
    background: var(--bg);
  }
  .top {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 16px;
  }
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
  }
  p {
    margin: 2px 0 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .split {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 12px;
  }
  .from {
    margin: 8px 0 -8px;
  }
  .from button {
    width: 100%;
    min-height: 48px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0;
    text-align: left;
    color: var(--ink);
    font-size: 14px;
  }
  .from button + button {
    border-top: 1px solid var(--line);
  }
  .from b {
    font-weight: 750;
  }
  .from span {
    flex: 1;
    text-align: right;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
</style>
