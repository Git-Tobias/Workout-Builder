<script lang="ts">
import { tick } from 'svelte';
import { addDays, isoWeek, weekStart } from '../core/calendar/dates';
import { type PatternProgress, reached } from '../core/calendar/progress';
import { sumOf } from '../core/calendar/sets';
import type { PatternFamily } from '../core/library/exercise';
import { BODY, CAL, doneAmountLabel, FAMILY_LABEL, num, PAUSE, PROG } from '../i18n/de';
import BodyMap from './BodyMap.svelte';
import CalendarHead from './CalendarHead.svelte';
import LoadHelp from './help/LoadHelp.svelte';
import PatternBar from './PatternBar.svelte';
import PatternDetail from './PatternDetail.svelte';
import { averageOf, lastDayOf, progressOf, progressView, SPANS, type Span, setsOf, volumeOf, volumesOf } from './progress.svelte';
import RangeSets from './RangeSets.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import Icon from './ui/Icon.svelte';
import Segmented from './ui/Segmented.svelte';
import { swipe } from './ui/swipe';
import VolumeFacts from './VolumeFacts.svelte';
import WeekChart, { MIN_WEEKS } from './WeekChart.svelte';

// Kalender „Fortschritt“ (E-203): je Muster, wie viel gemacht, geplant und zum Ziel offen ist. Antippen klappt auf, was die
// Zeile nicht sagt; eine eigene Seite je Muster würde nur wiederholen.
let { date }: { date: string } = $props();

/** So viele Felder passen in eine Zeile; darüber wird der Balken durchgehend. */
const MAX_FIELDS = 14;

const today = $derived(currentDay.iso);
const span = $derived(progressView.span);
const to = $derived(weekStart(date));
const from = $derived(addDays(to, -7 * (span - 1)));
/** Vorbei: Dann hilft „zuletzt gestern“ nicht, es war nicht in diesem Zeitraum (B-314). */
const isPast = $derived(to < weekStart(today));
const isCurrent = $derived(to === weekStart(today));
const rows = $derived(progressOf(date, span));
const sets = $derived(setsOf(date, span));
const scale = $derived(Math.max(1, ...rows.map((r) => Math.max(r.goal?.units ?? 0, r.done + r.planned))));
const solid = $derived(span > 4 || scale > MAX_FIELDS);
let choosing = $state(false);
let patternCard = $state<HTMLElement | undefined>();

const measure = $derived(progressView.measure);
const bars = $derived.by(() => {
  const n = Math.max(MIN_WEEKS, span);
  return volumesOf(date, n).map((w, i) => ({
    week: isoWeek(w.start).week,
    inSpan: i >= n - span,
    values: [w[measure]],
    planned: w.planned[measure],
  }));
});
const average = $derived(averageOf(date, measure));

const show = (d: string) => router.replace({ tab: 'kalender', view: 'fortschritt', date: d });

function toggle(f: PatternFamily) {
  progressView.show(progressView.open === f ? undefined : f);
}

/** Aus der Figur zum Muster in der Liste (E-291). Die Taste dort ist dann weg, deshalb geht der Fokus mit. */
async function openPattern(f: PatternFamily) {
  progressView.show(f);
  await tick();
  const row = patternCard?.querySelector<HTMLElement>('[aria-expanded="true"]');
  row?.focus({ preventScroll: true });
  row?.scrollIntoView({ block: 'center' });
}

function choose(id: string) {
  progressView.span = SPANS.find((s) => String(s) === id) ?? (4 satisfies Span);
  choosing = false;
}

const amount = (r: PatternProgress) =>
  (r.paused ? `${PAUSE.paused} · ` : '') +
  (r.done || r.goal?.reps ? doneAmountLabel(r.amount, r.goal?.reps) : isPast ? PROG.none : PROG.last(lastDayOf(r.family), today));
</script>

<main class="page broad" {@attach swipe((n) => show(addDays(date, 7 * span * n)))}>
  <CalendarHead
    view="fortschritt"
    {date}
    title={CAL.progress}
    ontoday={isCurrent ? undefined : () => show(today)}
    arrows={{ prevLabel: PROG.earlier, nextLabel: PROG.later, onprev: () => show(addDays(date, -7 * span)), onnext: () => show(addDays(date, 7 * span)) }}
  >
    <span>{span === 1 ? PROG.week(isoWeek(to).week, CAL.range(to, addDays(to, 6))) : PROG.weeks(isoWeek(from).week, isoWeek(to).week)}</span>
    {#if isCurrent}<span>{span === 1 ? CAL.thisWeek : PROG.current}</span>{/if}
  </CalendarHead>

  <button class="chip span" aria-haspopup="dialog" aria-label="{PROG.spanTitle}: {PROG.span(span)}" onclick={() => (choosing = true)}>
    {PROG.span(span)}<Icon name="down" size={16} />
  </button>

  <div class="cols">
    <div>
      <VolumeFacts volume={volumeOf(date, span)} />
      <section class="card">
        <div class="head">
          <div class="titled"><h2>{PROG.each}</h2>{#if measure === 'load'}<LoadHelp />{/if}</div>
          <Segmented
            label={PROG.each}
            options={[{ value: 'minutes', label: CAL.minutes }, { value: 'load', label: PROG.load }]}
            value={measure}
            onchange={(m) => (progressView.measure = m)}
          />
        </div>
        {#if bars.some((b) => b.values[0] || b.planned)}
          <WeekChart {bars} average={average?.value} />
          {#if average?.value}<p class="none avg"><i aria-hidden="true"></i>{CAL.average(average)}</p>{/if}
        {:else}<p class="none">{measure === 'load' ? PROG.noLoad : PROG.noWeeks(bars.length)}</p>{/if}
      </section>

    </div>
    <div>
      <section class="card" bind:this={patternCard}>
        <div class="head">
          <h2>{CAL.patterns}</h2>
          <Segmented
            label={BODY.view}
            options={[{ value: 'list', label: BODY.list }, { value: 'figure', label: BODY.figure }]}
            value={progressView.view}
            onchange={(v) => (progressView.view = v)}
          />
        </div>
        {#if progressView.view === 'figure'}
          <BodyMap {rows} {date} {span} {sets} {amount} onopen={openPattern} />
        {:else}
        {#if sumOf(sets.total) || sets.missing}<div class="split"><RangeSets sets={sets.total} missing={sets.missing} /></div>{/if}
        {#each rows as r (r.family)}
          {const open = $derived(progressView.open === r.family)}
          <div class="pattern">
            <button class="row" aria-expanded={open} onclick={() => toggle(r.family)}>
              <Icon name={r.family} />
              <span class="text">
                <span class="top">
                  <b>{FAMILY_LABEL[r.family]}</b>
                  <PatternBar done={r.done} planned={r.planned} goal={r.goal?.units ?? 0} {scale} {solid} />
                  <span class="units">
                    {r.goal?.units ? CAL.soll(r.done, r.goal.units) : num(r.done)}
                    {#if reached(r)}<Icon name="check" size={16} /><span class="sr">{CAL.reached}</span>{/if}
                    {#if r.planned}<span class="sr">{CAL.plusPlanned(r.planned)}</span>{/if}
                  </span>
                </span>
                <small>{amount(r)}</small>
              </span>
              <Icon name={open ? 'up' : 'down'} size={16} />
            </button>
            {#if open}<PatternDetail row={r} {date} {span} sets={sets.families[r.family]} />{/if}
          </div>
        {/each}
        <p class="legend" aria-hidden="true">
          <span><i class="done"></i>{CAL.done}</span>
          <span><i class="planned"></i>{CAL.planned}</span>
          {#if !solid && rows.some((r) => r.goal?.units)}<span><i class="open"></i>{PROG.open}</span>{/if}
        </p>
        {/if}
      </section>
    </div>
  </div>
</main>

{#if choosing}
  <ChoiceSheet
    title={PROG.spanTitle}
    choices={SPANS.map((s) => ({ id: String(s), name: PROG.span(s) }))}
    value={String(span)}
    onchoose={choose}
    onclose={() => (choosing = false)}
  />
{/if}

<style>
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 8px;
  }
  .span {
    align-self: flex-start;
  }
  .none {
    margin: 8px 0 0;
  }
  /* Legende zur gestrichelten Linie im Diagramm. */
  .avg {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .avg i {
    width: 20px;
    border-top: 2px dashed var(--ink);
  }
  .split {
    margin: 12px 0;
  }
  .split + .pattern,
  .pattern + .pattern {
    border-top: 1px solid var(--line);
  }
  .row {
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 6px 0;
    text-align: left;
    color: var(--ink);
  }
  .row > :global(svg) {
    flex: none;
  }
  .row > :global(svg:last-child) {
    color: var(--ink2);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .top {
    display: grid;
    grid-template-columns: 56px 1fr 60px;
    align-items: center;
    gap: 8px;
  }
  b {
    font-size: 16px;
    font-weight: 750;
  }
  .units {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 2px;
    font-size: 14px;
    font-weight: 800;
  }
  .legend {
    display: flex;
    gap: 16px;
    margin: 8px 0 0;
    font-size: 12px;
    color: var(--ink2);
  }
  .legend span {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .legend i {
    width: 14px;
    height: 10px;
    border-radius: 4px;
  }
  .done {
    background: var(--acc);
  }
  .planned {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  .open {
    background: var(--chip);
    box-shadow: inset 0 0 0 1px var(--line2);
  }
</style>
