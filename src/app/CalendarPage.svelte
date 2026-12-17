<script lang="ts">
import { todayIso } from '../adapters/clock';
import { addDays, daysBetween, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { type DayItem, dayItems, familiesWith, weekPatterns } from '../core/calendar/week';
import { formatClock } from '../core/timer/format';
import { CAL, ED, FAMILY_LABEL } from '../i18n/de';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';

// Kalender-Woche (Entwurf KW-Woche, E-095, E-142): Tage mit Gemachtem und Geplantem, der gewählte Tag darunter,
// dann das Muster-Raster. Der Tag steht in der Adresse, damit Zurück und Neuladen ihn behalten.
interface Props {
  date: string | undefined;
}
let { date }: Props = $props();

const today = todayIso();
const day = $derived(date ?? today);
const days = $derived(weekDays(day));
const kw = $derived(isoWeek(day));
const families = $derived(familiesWith(library.exercises));
const items = $derived(dayItems(day, plans.list, historyLog.list));
const rows = $derived(weekPatterns(days, plans.list, historyLog.list, families));
const marks = $derived(days.map((d) => dayItems(d, plans.list, historyLog.list)));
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
  router.go({ tab: 'start', view: 'briefing', id: it.kind === 'planned' ? it.plan.id : it.workout.id });
}
</script>

<main class="page">
  <div>
    <h1 class="page-title">{CAL.title(kw.week)}</h1>
    <p class="page-sub">{CAL.range(days[0] ?? day, days[6] ?? day)}</p>
  </div>

  <div class="tools">
    <button class="round" aria-label={CAL.prev} onclick={() => show(addDays(day, -7))}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </button>
    <button class="round" aria-label={CAL.next} onclick={() => show(addDays(day, 7))}>
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>
    </button>
    {#if !isThisWeek}<button class="chip" onclick={() => show(today)}>{CAL.thisWeek}</button>{/if}
    <button class="pill outline plan" onclick={() => router.go({ tab: 'kalender', view: 'planen', date: day })}>
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"
        ><rect x="4" y="5.5" width="16" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2" /><path d="M4 10h16M9 3.5v4M15 3.5v4" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg
      >
      {CAL.plan}
    </button>
  </div>

  <div class="strip" role="group" aria-label={CAL.days}>
    {#each days as d, i (d)}
      {@const list = marks[i] ?? []}
      {@const done = list.some((x) => x.kind === 'done')}
      {@const planned = list.some((x) => x.kind === 'planned')}
      <button class="day" class:today={d === today} aria-pressed={d === day} onclick={() => show(d)} aria-label={CAL.dayHead(d, i, d === today)}>
        <span class="wd">{CAL.weekday(i)}</span>
        <span class="num">{Number(d.slice(8))}</span>
        <span class="mark" class:done class:planned={planned && !done} aria-hidden="true"></span>
      </button>
    {/each}
  </div>

  <section class="card">
    <h2 class="dhead">{CAL.dayHead(day, days.indexOf(day), day === today)}</h2>
    {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
      <button class="item" onclick={() => open(it)} aria-label={CAL.open(it.workout.name)}>
        <span class="text">
          <span class="name">{it.workout.name || ED.untitled}</span>
          <span class="meta">{meta(it)}</span>
        </span>
        {#if it.kind === 'done'}
          <span class="state done" title={CAL.done}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </span>
        {:else}
          <span class="state play" title={CAL.planned}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          </span>
        {/if}
      </button>
    {:else}
      <p class="none">{CAL.nothing}</p>
    {/each}
  </section>

  <section class="card">
    <h2 class="dhead">{CAL.patterns}</h2>
    <table>
      <thead>
        <tr>
          <th scope="col"><span class="sr">Muster</span></th>
          {#each days as d, i (d)}<th scope="col" class:sel={d === day}>{CAL.weekday(i)}</th>{/each}
          <th scope="col" class="num-col">{CAL.weekCol}</th>
          <th scope="col" class="num-col">{CAL.lastCol}</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as r (r.family)}
          <tr>
            <th scope="row">{FAMILY_LABEL[r.family]}</th>
            {#each r.days as m, i (i)}
              <td class:sel={days[i] === day}>
                {#if m}<span class="dot {m}" role="img" aria-label={m === 'done' ? CAL.done : CAL.planned}></span>{:else}<span class="dot none" aria-hidden="true"></span>{/if}
              </td>
            {/each}
            <td class="num-col count">{r.done}{#if r.planned}<span class="plus">{' '}+{r.planned}</span>{/if}</td>
            <td class="num-col last">{r.last ? CAL.agoShort(daysBetween(r.last, today)) : '–'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
    <p class="legend">
      <span><span class="dot done" aria-hidden="true"></span>{CAL.done}</span>
      <span><span class="dot planned" aria-hidden="true"></span>{CAL.planned}</span>
    </p>
    <p class="hint">{CAL.patternsHint}</p>
  </section>
</main>

<style>
  .tools {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  /* Symbolknopf 40 px sichtbar, Tippfläche 48 px (E-097). */
  .round {
    position: relative;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    background: var(--surf);
    color: var(--ink);
    border: 1.5px solid var(--line2);
  }
  .round::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
  .plan {
    margin-left: auto;
    min-height: 48px;
    padding: 0 18px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .strip {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    gap: 4px;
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
    font-size: 17px;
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
  .state.done {
    background: var(--chip);
    color: var(--acc-ink);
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
    width: 64px;
    text-align: left;
    font-size: 14px;
    font-weight: 750;
  }
  thead th:first-child {
    width: 64px;
  }
  .sel {
    background: var(--chip);
  }
  .num-col {
    width: 52px;
    text-align: right;
  }
  .count {
    font-size: 14px;
    font-weight: 800;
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
