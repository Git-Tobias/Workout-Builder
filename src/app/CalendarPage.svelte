<script lang="ts">
import { addDays, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { relevant } from '../core/calendar/progress';
import { type DayItem, dayItems, familiesOf, patternCounter } from '../core/calendar/week';
import type { PatternFamily } from '../core/library/exercise';
import { formatClock } from '../core/timer/format';
import { CAL, dayOfMonth, ED, FAMILY_LABEL, LOG } from '../i18n/de';
import CalendarTabs from './CalendarTabs.svelte';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import PatternOverview from './PatternOverview.svelte';
import { plans } from './plans.svelte';
import { averageOf, progressOf, progressView, volumeOf } from './progress.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import DayCell from './ui/DayCell.svelte';
import DoneMark from './ui/DoneMark.svelte';
import Icon from './ui/Icon.svelte';
import PrevNext from './ui/PrevNext.svelte';
import { swipe } from './ui/swipe';
import VolumeFacts from './VolumeFacts.svelte';
import WeekLoad from './WeekLoad.svelte';

// Kalender-Woche (Entwurf KW-Woche, E-095, E-142): Tage mit Gemachtem und Geplantem, der gewählte Tag darunter,
// dann die kurze Übersicht der Muster (E-203). Der Tag steht in der Adresse, damit Zurück und Neuladen ihn behalten.
interface Props {
  date: string | undefined;
}
let { date }: Props = $props();

const today = $derived(currentDay.iso);
const day = $derived(date ?? today);
const days = $derived(weekDays(day));
const kw = $derived(isoWeek(day));
const count = $derived(patternCounter(library.exercises));
const items = $derived(dayItems(day, plans.list, historyLog.list));
const rows = $derived(relevant(progressOf(day, 1)));
const goal = $derived(goals.get(weekStart(day)));
const marks = $derived(days.map((d) => dayItems(d, plans.list, historyLog.list)));
/** Workouts der übrigen Tage: in jeder Woche ist alles auf einen Blick da, nicht nur der gewählte Tag (E-180). */
const others = $derived(days.flatMap((d, i) => (d === day ? [] : (marks[i] ?? []).map((it) => ({ d, it })))));
const isThisWeek = $derived(weekStart(day) === weekStart(today));

const show = (d: string) => router.replace({ tab: 'kalender', view: 'woche', date: d });

function meta(it: DayItem): string {
  const fam = familiesOf(it, count)
    .slice(0, 3)
    .map((f) => FAMILY_LABEL[f]);
  if (it.kind === 'done') return [CAL.gross(formatClock(it.entry.grossMs, false)), ...fam].join(' · ');
  return fam.join(' · ');
}

function openPattern(f: PatternFamily) {
  progressView.show(f);
  router.go({ tab: 'kalender', view: 'fortschritt', date: day });
}

function open(it: DayItem) {
  // Gemachtes zeigt sein Ergebnis (E-180), Geplantes sein Briefing.
  if (it.kind === 'done') router.go({ tab: 'kalender', view: 'ergebnis', id: it.entry.id });
  else router.go({ tab: 'start', view: 'briefing', id: it.plan.id });
}
</script>

<main class="page" {@attach swipe((n) => show(addDays(day, 7 * n)))}>
  <div>
    <h1 class="page-title">{CAL.title(kw.week)}</h1>
    <div class="sub">
      <p class="page-sub lines">
        <span>
          {CAL.range(days[0] ?? day, days[6] ?? day)}
          {#if !isThisWeek}· <button class="link" onclick={() => show(today)}>{CAL.thisWeek}</button>{/if}
        </span>
        {#if goal?.atp}<span class="atp">{goal.atp}</span>{/if}
      </p>
      <PrevNext prevLabel={CAL.prev} nextLabel={CAL.next} onprev={() => show(addDays(day, -7))} onnext={() => show(addDays(day, 7))} />
    </div>
  </div>

  <CalendarTabs view="woche" date={day} />

  <div class="strip" role="group" aria-label={CAL.days}>
    {#each days as d, i (d)}
      {const list = $derived(marks[i] ?? [])}
      {const done = $derived(list.some((x) => x.kind === 'done'))}
      {const planned = $derived(list.some((x) => x.kind === 'planned'))}
      <button class={['day', { today: d === today }]} aria-pressed={d === day} onclick={() => show(d)} aria-label={CAL.dayHead(d, i, d === today)}>
        <span class="wd">{CAL.weekday(i)}</span>
        <span class="num">{dayOfMonth(d)}</span>
        <span class={['mark', { done, planned: planned && !done }]} aria-hidden="true"></span>
      </button>
    {/each}
  </div>

  <section class="card">
    <div class="rhead">
      <h2 class="dhead">{CAL.dayHead(day, days.indexOf(day), day === today)}</h2>
      <button class="link" onclick={() => router.go({ tab: 'kalender', view: 'planen', date: day })}>{CAL.plan}</button>
    </div>
    {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
      {@render row(it)}
    {:else}
      <p class="none">{CAL.nothing}</p>
    {/each}
    {#if day <= today}
      <button class="log" onclick={() => router.go({ tab: 'kalender', view: 'nachtragen', date: day })}><Icon name="plus" size={16} />{LOG.title}</button>
    {/if}
  </section>

  {#if others.length}
    <section class="card">
      <h2 class="dhead">{CAL.others}</h2>
      {#each others as o (o.it.kind === 'done' ? o.it.entry.id : o.it.plan.id)}
        {@render row(o.it, o.d)}
      {/each}
    </section>
  {/if}

  <VolumeFacts volume={volumeOf(day, 1)} />
  <WeekLoad volume={volumeOf(day, 1)} average={averageOf(day, 'load')} />

  <section class="card">
    <div class="rhead">
      <h2 class="dhead">{CAL.patterns}</h2>
      <button class="link" aria-label={goal ? CAL.goalsOpen : CAL.setGoals} onclick={() => router.go({ tab: 'kalender', view: 'ziele', date: day })}
        >{goal ? CAL.goals : CAL.setGoals}</button
      >
    </div>
    {#if rows.length}<PatternOverview {rows} onopen={openPattern} />{:else}<p class="none">{CAL.noPatterns}</p>{/if}
  </section>
</main>

{#snippet row(it: DayItem, d?: string)}
  <button class="item" onclick={() => open(it)} aria-label={CAL.open(it.workout.name, d)}>
    {#if d}<DayCell date={d} />{/if}
    <span class="text">
      <span class="name">{it.workout.name || ED.untitled}</span>
      <span class="meta">{meta(it)}</span>
    </span>
    {#if it.kind === 'done'}
      <span title={CAL.done}><DoneMark /></span>
    {:else}
      <span class="state play" title={CAL.planned}>
        <Icon name="play" />
      </span>
    {/if}
  </button>
{/snippet}

<style>
  .lines {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .lines span {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .atp {
    font-weight: 700;
    color: var(--ink);
  }
  .sub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .link {
    position: relative;
    font: inherit;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .link::after {
    content: "";
    position: absolute;
    inset: -15px -6px;
  }
  .strip {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
  }
  .day {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-height: 72px;
    padding: 6px 0;
    border-radius: 999px;
    color: var(--ink);
  }
  .wd {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
  }
  .num {
    width: 36px;
    height: 36px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    font-size: 16px;
    font-weight: 800;
  }
  .day.today .num {
    box-shadow: inset 0 0 0 2px var(--acc);
    color: var(--acc-ink);
  }
  .day[aria-pressed="true"] .num {
    background: var(--acc);
    color: var(--on-acc);
    box-shadow: none;
  }
  .mark {
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .mark.done {
    background: var(--acc);
  }
  .mark.planned {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .dhead {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 4px 0;
    text-align: left;
    color: var(--ink);
    border-top: 1px solid var(--line);
  }
  .item:first-of-type {
    border-top: 0;
  }
  .text {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .name {
    font-size: 18px;
    font-weight: 750;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .meta {
    font-size: 13px;
    color: var(--ink2);
  }
  .state {
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    border-radius: 50%;
    display: grid;
    place-items: center;
  }
  .state.play {
    background: var(--acc);
    color: var(--on-acc);
  }
  .none {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .log {
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 48px;
    margin-bottom: -8px;
    padding: 0;
    font-size: 14px;
    font-weight: 750;
    color: var(--acc-ink);
  }
  .rhead {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
</style>
