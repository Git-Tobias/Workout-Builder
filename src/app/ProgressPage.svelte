<script lang="ts">
import { tick } from 'svelte';
import { addDays, isoWeek, weekStart } from '../core/calendar/dates';
import { missing, type PatternProgress } from '../core/calendar/progress';
import { sumOf } from '../core/calendar/sets';
import type { PatternFamily } from '../core/library/exercise';
import { BODY, CAL, doneAmountLabel, PAUSE, PROG } from '../i18n/de';
import BodyMap from './BodyMap.svelte';
import CalendarHead from './CalendarHead.svelte';
import RangesHelp from './help/RangesHelp.svelte';
import PatternDetail from './PatternDetail.svelte';
import PatternRow from './PatternRow.svelte';
import { lastDayOf, progressOf, progressView, SPANS, type Span, setsOf } from './progress.svelte';
import RangeNames from './RangeNames.svelte';
import { router } from './router.svelte';
import TotalsCard from './TotalsCard.svelte';
import { currentDay } from './today.svelte';
import ChoiceSheet from './ui/ChoiceSheet.svelte';
import Icon from './ui/Icon.svelte';
import Segmented from './ui/Segmented.svelte';
import { swipe } from './ui/swipe';

// Kalender „Fortschritt“ (E-203, E-324): die Gesamtwerte je Woche und je Muster Einheiten und Sätze. Antippen klappt auf, was die
// Zeile nicht sagt; eine eigene Seite je Muster würde nur wiederholen.
let { date }: { date: string } = $props();

/** So viele Felder passen in eine Zeile; darüber wird der Balken durchgehend. */
const MAX_FIELDS = 14;

const today = $derived(currentDay.iso);
const span = $derived(progressView.span);
const to = $derived(weekStart(date));
const from = $derived(addDays(to, -7 * (span - 1)));
const period = $derived(span === 1 ? CAL.title(isoWeek(to).week) : PROG.weeks(isoWeek(from).week, isoWeek(to).week));
/** Dahinter: wie lang er ist. Eine Woche sagt es selbst. */
const detail = $derived(span === 1 ? '' : ` · ${PROG.span(span)}`);
/** Vorbei: Dann hilft „zuletzt gestern“ nicht, es war nicht in diesem Zeitraum (B-314). */
const isPast = $derived(to < weekStart(today));
const isCurrent = $derived(to === weekStart(today));
const rows = $derived(progressOf(date, span));
const sets = $derived(setsOf(date, span));
const view = $derived(progressView.view);
const scale = $derived(Math.max(1, ...rows.map((r) => Math.max(r.goal?.units ?? 0, r.done + r.planned))));
const solid = $derived(span > 4 || scale > MAX_FIELDS);
const mostSets = $derived(Math.max(1, ...Object.values(sets.families).map(sumOf)));
/** Workouts, deren Sätze fehlen. Zeigt die Karte darüber die Sätze des Zeitraums, steht es schon dort. */
const unknown = $derived(progressView.measure === 'sets' && !progressView.week ? 0 : sets.missing);
let choosing = $state(false);
let patternCard = $state<HTMLElement | undefined>();

function show(d: string) {
  progressView.clearWeeks();
  router.replace({ tab: 'kalender', view: 'fortschritt', date: d });
}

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
  progressView.clearWeeks();
  choosing = false;
}

/** Ohne Training: wann zuletzt, in einem vergangenen Zeitraum nur, dass nichts war. */
const idle = (r: PatternProgress) => (isPast ? PROG.none : PROG.last(lastDayOf(r.family), today));
const amount = (r: PatternProgress) =>
  (r.paused ? `${PAUSE.paused} · ` : '') + (r.done || r.goal?.reps ? doneAmountLabel(r.amount, r.goal?.reps) : idle(r));
</script>

<main class="page broad" {@attach swipe((n) => show(addDays(date, 7 * span * n)))}>
  <CalendarHead
    view="fortschritt"
    {date}
    title={CAL.progress}
    ontoday={isCurrent ? undefined : () => show(today)}
    arrows={{ prevLabel: PROG.earlier, nextLabel: PROG.later, onprev: () => show(addDays(date, -7 * span)), onnext: () => show(addDays(date, 7 * span)) }}
  >
    {#snippet children()}
      <span class="fit">
        <button class="span" aria-haspopup="dialog" aria-label="{PROG.spanTitle}: {period}{detail}" onclick={() => (choosing = true)}>
          <span>{period}<span class="detail">{detail}</span></span><Icon name="down" size={16} />
        </button>
      </span>
      <span class="days">{CAL.range(from, addDays(to, 6))}</span>
    {/snippet}
  </CalendarHead>

  <div class="cols">
    <div><TotalsCard {date} {span} {period} {sets} /></div>
    <div>
      <section class="card" bind:this={patternCard}>
        <h2>{CAL.patterns}</h2>
        <div class="views">
          <Segmented
            label={BODY.view}
            options={[{ value: 'units', label: BODY.units }, { value: 'ranges', label: BODY.ranges }, { value: 'figure', label: BODY.figure }]}
            value={view}
            onchange={(v) => (progressView.view = v)}
          />
        </div>
        {#if view === 'figure'}
          <BodyMap {rows} {date} {span} {sets} missing={unknown} {amount} onopen={openPattern} />
        {:else}
          {#if view === 'ranges'}
            <div class="titled"><h3>{PROG.sets}</h3><RangesHelp /></div>
            <RangeNames />
          {/if}
          {#each rows as r (r.family)}
            {const open = $derived(progressView.open === r.family)}
            <div class="pattern">
              <PatternRow
                row={r}
                {open}
                {amount}
                idle={idle(r)}
                scale={view === 'ranges' ? mostSets : scale}
                {solid}
                sets={view === 'ranges' ? sets.families[r.family] : undefined}
                unknown={sets.unknown.has(r.family)}
                onclick={() => toggle(r.family)}
              />
              {#if open}<PatternDetail row={r} {date} {span} {period} sets={sets.families[r.family]} />{/if}
            </div>
          {/each}
          {#if view === 'units'}
            <p class="legend" aria-hidden="true">
              {#if rows.some((r) => r.done)}<span><i class="done"></i>{CAL.done}</span>{/if}
              {#if rows.some((r) => r.planned)}<span><i class="planned"></i>{CAL.planned}</span>{/if}
              {#if !solid && rows.some(missing)}<span><i class="open"></i>{PROG.open}</span>{/if}
              {#if rows.some((r) => r.goal?.units)}<span><i class="goal"></i>{PROG.goal}</span>{/if}
            </p>
          {:else if unknown}
            <p class="hint">{PROG.missingSets(unknown)}</p>
          {/if}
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
  /* Der Zeitraum unter dem Titel ist die Taste, die ihn ändert (E-348). */
  .fit {
    display: block;
    container-type: inline-size;
  }
  .span {
    position: relative;
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    font-weight: 750;
    line-height: 17px;
    white-space: nowrap;
    color: var(--acc-ink);
  }
  .span::after {
    content: "";
    position: absolute;
    inset: -16px -8px;
  }
  /* Kein Platz neben „Zu heute“: Wie viele Wochen es sind, sagt schon „41 bis 52“. */
  @container (max-width: 199px) {
    .detail {
      display: none;
    }
    .span {
      gap: 0;
    }
  }
  /* Die Tage dazu (E-349), klein auch im festen Kopf (ui/PageHead). */
  .days {
    display: block;
    font-size: 13px;
    line-height: 17px;
    white-space: nowrap;
  }
  .views {
    margin: 10px 0 8px;
  }
  .titled {
    min-height: 28px;
  }
  .pattern {
    border-top: 1px solid var(--line);
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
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
    background: var(--acc-ink);
  }
  .planned {
    box-shadow: inset 0 0 0 2px var(--acc-ink);
  }
  .open {
    background: var(--chip);
    box-shadow: inset 0 0 0 1px var(--line2);
  }
  .legend .goal {
    width: 2px;
    height: 14px;
    border-radius: 0;
    background: var(--ink);
  }
  .hint {
    margin-top: 8px;
  }
</style>
