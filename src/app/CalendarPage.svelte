<script lang="ts">
import { addDays, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { hasGoals } from '../core/calendar/goals';
import { relevant } from '../core/calendar/progress';
import { type DayItem, dayItems, familiesOf, isMissed, marksOf } from '../core/calendar/week';
import type { PatternFamily } from '../core/library/exercise';
import { formatClock } from '../core/timer/format';
import { grossOf } from '../core/workout/history';
import type { PlannedWorkout } from '../core/workout/plan';
import { CAL, dayOfMonth, ED, FAMILY_LABEL, LOG } from '../i18n/de';
import CalendarHead from './CalendarHead.svelte';
import { counter } from './counted.svelte';
import DayMarks from './DayMarks.svelte';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import PatternOverview from './PatternOverview.svelte';
import { plans } from './plans.svelte';
import { averageOf, progressOf, progressView, volumeOf } from './progress.svelte';
import { replan } from './replan';
import { router } from './router.svelte';
import { Saving } from './saving.svelte';
import { currentDay } from './today.svelte';
import DayCell from './ui/DayCell.svelte';
import DoneMark from './ui/DoneMark.svelte';
import Icon from './ui/Icon.svelte';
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
const items = $derived(dayItems(day, plans.list, historyLog.list));
const rows = $derived(relevant(progressOf(day, 1)));
const goal = $derived(goals.get(weekStart(day)));
const week = $derived(days.map((d) => dayItems(d, plans.list, historyLog.list)));
/** Workouts der übrigen Tage: in jeder Woche ist alles auf einen Blick da, nicht nur der gewählte Tag (E-180). */
const others = $derived(days.flatMap((d, i) => (d === day ? [] : (week[i] ?? []).map((it) => ({ d, it })))));
/** Eine Woche, die vorbei ist, lässt sich nicht mehr planen (B-312). */
const isOver = $derived(weekStart(day) < weekStart(today));
const isThisWeek = $derived(weekStart(day) === weekStart(today));

const show = (d: string) => router.replace({ tab: 'kalender', view: 'woche', date: d });

function meta(it: DayItem): string {
  const fam = familiesOf(it, counter())
    .slice(0, 3)
    .map((f) => FAMILY_LABEL[f]);
  if (it.kind === 'done') return [CAL.gross(formatClock(grossOf(it.entry), false)), ...fam].join(' · ');
  return [isMissed(it, today) ? CAL.missed : '', ...fam].filter(Boolean).join(' · ');
}

const saving = new Saving();
/** Was sich zuletzt nicht umlegen ließ: Der Grund steht unter diesem Workout (P-19). */
let moved = $state('');
const catchUp = (p: PlannedWorkout) =>
  saving.once(() => {
    moved = p.id;
    return replan(p, today);
  }, CAL.saveError);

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

<main class="page broad" {@attach swipe((n) => show(addDays(day, 7 * n)))}>
  <CalendarHead
    view="woche"
    date={day}
    title={CAL.title(kw.week)}
    ontoday={isThisWeek ? undefined : () => show(today)}
    arrows={{ prevLabel: CAL.prev, nextLabel: CAL.next, onprev: () => show(addDays(day, -7)), onnext: () => show(addDays(day, 7)) }}
  >
    <span class="line">{CAL.range(days[0] ?? day, days[6] ?? day)}{isThisWeek ? ` ${CAL.thisWeek}` : ''}</span>
    {#if goal?.atp}<span class="line atp">{goal.atp}</span>{/if}
  </CalendarHead>

  <div class="cols">
    <div>
      <div class="strip" role="group" aria-label={CAL.days}>
        {#each days as d, i (d)}
          {const marks = $derived(marksOf(week[i] ?? [], today))}
          <button class={['day', { today: d === today }]} aria-pressed={d === day} onclick={() => show(d)} aria-label={[CAL.dayHead(d, i, d === today), ...marks.map((m) => CAL[m])].join(' · ')}>
            <span class="wd">{CAL.weekday(i)}</span>
            <span class="num">{dayOfMonth(d)}</span>
            <DayMarks {marks} />
          </button>
        {/each}
      </div>

      <section class="card">
        <div class="rhead">
          <h2 class="dhead">{CAL.dayHead(day, days.indexOf(day), day === today)}</h2>
          {#if !isOver}<button class="link" onclick={() => router.go({ tab: 'kalender', view: 'planen', date: day })}>{CAL.plan}</button>{/if}
        </div>
        {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
          {@render row(it)}
        {:else}
          <p class="none">{day < today ? CAL.nothingDone : CAL.nothing}</p>
        {/each}
        {#if day <= today}
          <button class="log" onclick={() => router.go({ tab: 'kalender', view: 'nachtragen', date: day })}><Icon name="plus" size={16} />{items.some((it) => isMissed(it, today)) ? LOG.other : LOG.title}</button>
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

    </div>
    <div>
      <VolumeFacts volume={volumeOf(day, 1)} />
      <WeekLoad volume={volumeOf(day, 1)} average={averageOf(day, 'load')} />

      <section class="card">
        <div class="rhead">
          <h2 class="dhead">{CAL.patterns}</h2>
          <button class="link" aria-label={hasGoals(goal) ? CAL.goalsOpen : CAL.setGoals} onclick={() => router.go({ tab: 'kalender', view: 'ziele', date: day })}
            >{hasGoals(goal) ? CAL.goals : CAL.setGoals}</button
          >
        </div>
        {#if rows.length}<PatternOverview {rows} onopen={openPattern} />{:else}<p class="none">{isOver ? CAL.nothingDone : CAL.noPatterns}</p>{/if}
      </section>
    </div>
  </div>
</main>

{#snippet row(it: DayItem, d?: string)}
  <!-- „verpasst“ steht schon im Text, das Zeichen sagt dann nicht zusätzlich „geplant“ (B-184). -->
  {const mark = $derived(isMissed(it, today) ? undefined : CAL.planned)}
  {const name = $derived(it.workout.name || ED.untitled)}
  <div class="entry">
  <button class="item" onclick={() => open(it)}>
    {#if d}<DayCell date={d} />{/if}
    <span class="text">
      <span class="name">{name}</span>
      <span class="meta">{meta(it)}</span>
    </span>
    {#if it.kind === 'done'}
      <span title={CAL.done}><DoneMark /><span class="sr">{CAL.done}</span></span>
    {:else}
      <span class={['state', { play: mark }]} title={mark}>
        <Icon name="play" />
        <span class="sr">{mark}</span>
      </span>
    {/if}
  </button>
  {#if it.kind === 'planned' && !mark}
    <div class={['acts', { inset: d }]}>
      <button class="chip act" aria-label="{LOG.title}: {name}" onclick={() => router.go({ tab: 'kalender', view: 'nachtragen', date: it.plan.date, plan: it.plan.id })}>{LOG.title}</button>
      <button class="chip act" aria-label="{CAL.catchUp}: {name}" onclick={() => catchUp(it.plan)}>{CAL.catchUp}</button>
    </div>
    {#if saving.error && moved === it.plan.id}<p class="error" role="alert">{saving.error}</p>{/if}
  {/if}
  </div>
{/snippet}

<style>
  .line {
    display: block;
  }
  .atp {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-weight: 700;
    color: var(--ink);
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
  .card {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 60px;
    padding: 4px 0;
    text-align: left;
    color: var(--ink);
  }
  .entry {
    display: flex;
    flex-direction: column;
  }
  .entry + .entry {
    border-top: 1px solid var(--line);
  }
  .acts {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    padding: 4px 0 12px;
  }
  /* Unter dem Namen, nicht unter dem Tag. */
  .inset {
    padding-left: 44px;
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
    background: var(--chip);
    color: var(--ink2);
  }
  .state.play {
    background: var(--acc);
    color: var(--on-acc);
  }
  .log {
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
