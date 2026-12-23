<script lang="ts">
import { addDays, daysBetween, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { type DayItem, dayItems, familiesWith, repsWith, weekPatterns } from '../core/calendar/week';
import { formatClock } from '../core/timer/format';
import { CAL, dayOfMonth, ED, FAMILY_LABEL, num } from '../i18n/de';
import CalendarTabs from './CalendarTabs.svelte';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import DayCell from './ui/DayCell.svelte';
import DoneMark from './ui/DoneMark.svelte';
import Icon from './ui/Icon.svelte';
import PrevNext from './ui/PrevNext.svelte';

// Kalender-Woche (Entwurf KW-Woche, E-095, E-142): Tage mit Gemachtem und Geplantem, der gewählte Tag darunter,
// dann das Muster-Raster. Der Tag steht in der Adresse, damit Zurück und Neuladen ihn behalten.
interface Props {
  date: string | undefined;
}
let { date }: Props = $props();

const today = $derived(currentDay.iso);
const day = $derived(date ?? today);
const days = $derived(weekDays(day));
const kw = $derived(isoWeek(day));
const families = $derived(familiesWith(library.exercises));
const items = $derived(dayItems(day, plans.list, historyLog.list));
const rows = $derived(weekPatterns(days, plans.list, historyLog.list, families, repsWith(library.exercises)));
const goal = $derived(goals.get(weekStart(day)));
const marks = $derived(days.map((d) => dayItems(d, plans.list, historyLog.list)));
/** Workouts der übrigen Tage: in jeder Woche ist alles auf einen Blick da, nicht nur der gewählte Tag (E-180). */
const others = $derived(days.flatMap((d, i) => (d === day ? [] : (marks[i] ?? []).map((it) => ({ d, it })))));
const weekDone = $derived(marks.flat().filter((x) => x.kind === 'done').length);
const isThisWeek = $derived(weekStart(day) === weekStart(today));

const show = (d: string) => router.replace({ tab: 'kalender', view: 'woche', date: d });

function meta(it: DayItem): string {
  const fam = families(it.workout)
    .slice(0, 3)
    .map((f) => FAMILY_LABEL[f]);
  if (it.kind === 'done') return [CAL.gross(formatClock(it.entry.grossMs, false)), ...fam].join(' · ');
  return fam.join(' · ');
}

function open(it: DayItem) {
  // Gemachtes zeigt sein Ergebnis (E-180), Geplantes sein Briefing.
  if (it.kind === 'done') router.go({ tab: 'kalender', view: 'ergebnis', id: it.entry.id });
  else router.go({ tab: 'start', view: 'briefing', id: it.plan.id });
}
</script>

<main class="page">
  <div>
    <h1 class="page-title">{CAL.title(kw.week)}</h1>
    <div class="sub">
      <p class="page-sub lines">
        <span>
          {CAL.range(days[0] ?? day, days[6] ?? day)}
          {#if !isThisWeek}· <button class="link" onclick={() => show(today)}>{CAL.thisWeek}</button>{/if}
        </span>
        {#if goal?.atp || goal?.units}<span class="atp">{[goal.atp ?? '', CAL.unitsOf(weekDone, goal.units)].filter(Boolean).join(' · ')}</span>{/if}
      </p>
      <PrevNext prevLabel={CAL.prev} nextLabel={CAL.next} onprev={() => show(addDays(day, -7))} onnext={() => show(addDays(day, 7))} />
    </div>
  </div>

  <CalendarTabs view="woche" date={day} />

  <div class="strip" role="group" aria-label={CAL.days}>
    {#each days as d, i (d)}
      {@const list = marks[i] ?? []}
      {@const done = list.some((x) => x.kind === 'done')}
      {@const planned = list.some((x) => x.kind === 'planned')}
      <button class="day" class:today={d === today} aria-pressed={d === day} onclick={() => show(d)} aria-label={CAL.dayHead(d, i, d === today)}>
        <span class="wd">{CAL.weekday(i)}</span>
        <span class="num">{dayOfMonth(d)}</span>
        <span class="mark" class:done class:planned={planned && !done} aria-hidden="true"></span>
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
  </section>

  {#if others.length}
    <section class="card">
      <h2 class="dhead">{CAL.others}</h2>
      {#each others as o (o.it.kind === 'done' ? o.it.entry.id : o.it.plan.id)}
        {@render row(o.it, o.d)}
      {/each}
    </section>
  {/if}

  <section class="card">
    <div class="rhead">
      <h2 class="dhead">{CAL.patterns}</h2>
      <button class="link" aria-label={goal ? CAL.goalsOpen : CAL.setGoals} onclick={() => router.go({ tab: 'kalender', view: 'ziele', date: day })}
        >{goal ? CAL.goals : CAL.setGoals}</button
      >
    </div>
    <table>
      <thead>
        <tr>
          <th scope="col"><span class="sr">{CAL.patternCol}</span></th>
          {#each days as d, i (d)}<th scope="col" class:sel={d === day}>{CAL.weekday(i)}</th>{/each}
          <th scope="col" class="num-col wide-col">{CAL.weekCol}</th>
          <th scope="col" class="num-col">{CAL.lastCol}</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as r (r.family)}
          {@const g = goal?.patterns[r.family]}
          <tr>
            <th scope="row">
              {FAMILY_LABEL[r.family]}
              {#if g?.reps}<small class:reached={r.reps >= g.reps}>{CAL.repsOf(r.reps, g.reps)}</small>{/if}
            </th>
            {#each r.days as m, i (i)}
              <td class:sel={days[i] === day}>
                {#if m}<span class="dot {m}" role="img" aria-label={m === 'done' ? CAL.done : CAL.planned}></span>{:else}<span class="dot none" aria-hidden="true"></span>{/if}
              </td>
            {/each}
            <td class="num-col count">
              {#if g?.units}{CAL.soll(r.done, g.units)}{#if r.done >= g.units}<span class="sr">{CAL.reached}</span> <Icon name="check" size={16} />{/if}{:else}{num(r.done)}{/if}{#if r.planned}<span class="plus">{' '}+{num(r.planned)}</span>{/if}
            </td>
            <td class="num-col last">{r.last ? CAL.agoShort(daysBetween(r.last, today)) : '–'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <p class="legend">
      <span><span class="dot done" aria-hidden="true"></span>{CAL.done}</span>
      <span><span class="dot planned" aria-hidden="true"></span>{CAL.planned}</span>
    </p>
    {#if goal}<p class="hint">{CAL.patternsHint}</p>{/if}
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
  .none,
  .hint {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .hint {
    font-size: 13px;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    table-layout: fixed;
  }
  th,
  td {
    height: 28px;
    padding: 0;
    text-align: center;
  }
  thead th {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
  }
  tbody th {
    width: 56px;
    text-align: left;
    font-size: 14px;
    font-weight: 750;
  }
  thead th:first-child {
    width: 56px;
  }
  .sel {
    background: var(--chip);
  }
  .num-col {
    width: 50px;
    text-align: right;
  }
  .count :global(svg) {
    vertical-align: -3px;
  }
  .count {
    font-size: 14px;
    font-weight: 800;
    white-space: nowrap;
  }
  /* Platz für „2/1 ✓ +3“, sonst ragt der Wert in „zuletzt“ (B-095). */
  .wide-col {
    width: 66px;
  }
  tbody th small {
    display: block;
    font-size: 12px;
    font-weight: 650;
    color: var(--ink2);
    white-space: nowrap;
  }
  tbody th small.reached {
    color: var(--ink);
  }
  .rhead {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }
  .plus {
    font-weight: 650;
    color: var(--ink2);
  }
  .last {
    font-size: 12px;
    color: var(--ink2);
    white-space: nowrap;
  }
  .dot {
    display: inline-block;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    vertical-align: middle;
  }
  .dot.done {
    background: var(--acc);
  }
  .dot.planned {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  .dot.none {
    width: 6px;
    height: 6px;
    background: var(--line2);
  }
  .legend {
    display: flex;
    gap: 16px;
    margin: 0;
    font-size: 12px;
    color: var(--ink2);
  }
  .legend > span {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .legend .dot {
    width: 10px;
    height: 10px;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
</style>
