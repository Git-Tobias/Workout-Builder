<script lang="ts">
import { weekStart } from '../core/calendar/dates';
import { familiesWith, type MonthWeek, monthPatterns, monthWeeks } from '../core/calendar/week';
import { CAL, dayOfMonth, FAMILY_LABEL, num } from '../i18n/de';
import CalendarTabs from './CalendarTabs.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';
import { familyIcon } from './ui/icons';
import PrevNext from './ui/PrevNext.svelte';

// Kalender-Monat (Entwurf KW-Monat, E-095, E-143): Wochenzeilen mit Gemachtem und Geplantem; eine Woche
// antippen öffnet sie. Darunter die Muster des Monats.
interface Props {
  date: string;
}
let { date }: Props = $props();

const today = $derived(currentDay.iso);
const weeks = $derived(monthWeeks(date, plans.list, historyLog.list));
const done = $derived(weeks.reduce((n, w) => n + w.done, 0));
const planned = $derived(weeks.reduce((n, w) => n + w.planned, 0));
const pats = $derived(monthPatterns(date, historyLog.list, familiesWith(library.exercises)));
const max = $derived(Math.max(1, ...pats.map((p) => p.done)));

/** Ein Monat weiter oder zurück; der Tag wird der Erste, damit es keinen 31. Februar gibt. */
function shift(n: number) {
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7)) - 1 + n;
  const d = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  router.replace({ tab: 'kalender', view: 'monat', date: d });
}

/** In der Woche von heute landet man auf heute, sonst auf dem ersten Tag mit einem Workout, ohne eines auf Montag (E-180). */
function openWeek(w: MonthWeek) {
  const day = weekStart(today) === w.start ? today : (w.days.find((d) => d.mark)?.date ?? w.start);
  router.go({ tab: 'kalender', view: 'woche', date: day });
}
</script>

<main class="page">
  <div>
    <h1 class="page-title">{CAL.monthName(date)}</h1>
    <div class="sub">
      <p class="page-sub">{CAL.monthSub(date, done, planned)}</p>
      <PrevNext prevLabel={CAL.prevMonth} nextLabel={CAL.nextMonth} onprev={() => shift(-1)} onnext={() => shift(1)} />
    </div>
  </div>

  <CalendarTabs view="monat" {date} />

  <section class="card grid">
    <div class="row labels" aria-hidden="true">
      <span></span>
      {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}<span>{CAL.weekday(i)}</span>{/each}
    </div>
    {#each weeks as w (w.start)}
      <button class="row week" class:current={weekStart(today) === w.start} onclick={() => openWeek(w)} aria-label={CAL.weekRow(w.week, w.done, w.planned)}>
        <span class="kw"
          ><span>{CAL.kw(w.week)}</span>{#if w.done || w.planned}<b>{num(w.done)}{#if w.planned}<i>{' '}+{num(w.planned)}</i>{/if}</b>{/if}</span
        >
        {#each w.days as d (d.date)}
          <span class="cell" class:out={!d.inMonth}>
            <span class="n" class:today={d.date === today}>{dayOfMonth(d.date)}</span>
            <span class="bar {d.inMonth ? (d.mark ?? '') : ''}"></span>
          </span>
        {/each}
      </button>
    {/each}
  </section>

  <section class="card">
    <h2>{CAL.monthPatterns(date)}</h2>
    {#each pats as p (p.family)}
      <div class="pat">
        <span class="fam"><Icon name={familyIcon(p.family)} />{FAMILY_LABEL[p.family]}</span>
        <span class="track"><span class="fill" style:width="{(p.done / max) * 100}%"></span></span>
        <b>{num(p.done)}</b>
      </div>
    {:else}
      <p class="none">{CAL.monthEmpty}</p>
    {/each}
  </section>
</main>

<style>
  .sub {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .grid {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 12px 8px;
  }
  .row {
    display: grid;
    grid-template-columns: 48px repeat(7, 1fr);
    align-items: center;
  }
  .labels {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
    text-align: center;
    padding-bottom: 4px;
  }
  .week {
    min-height: 52px;
    padding: 4px 0;
    border-radius: 18px;
    color: var(--ink);
  }
  .week.current {
    background: var(--acc-soft);
  }
  .kw {
    display: flex;
    flex-direction: column;
    align-items: center;
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
    white-space: nowrap;
  }
  .kw b {
    font-size: 13px;
    font-weight: 800;
    color: var(--ink);
  }
  .kw i {
    font-style: normal;
    font-weight: 650;
    color: var(--ink2);
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    font-size: 14px;
    font-weight: 700;
  }
  .cell.out {
    color: var(--ink2);
    opacity: 0.55;
  }
  .n {
    width: 30px;
    height: 30px;
    display: grid;
    place-items: center;
    border-radius: 50%;
  }
  .n.today {
    box-shadow: inset 0 0 0 2px var(--acc);
    color: var(--acc-ink);
    background: var(--surf);
  }
  .bar {
    width: 18px;
    height: 5px;
    border-radius: 3px;
  }
  .bar.done {
    background: var(--acc);
  }
  .bar.planned {
    box-shadow: inset 0 0 0 1.5px var(--acc);
  }
  h2 {
    margin: 0 0 8px;
    font-size: 16px;
    font-weight: 750;
  }
  .pat {
    display: grid;
    grid-template-columns: 88px 1fr 28px;
    gap: 10px;
    align-items: center;
    min-height: 24px;
    font-size: 14px;
  }
  .fam {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 750;
  }
  .track {
    height: 8px;
    border-radius: 4px;
    background: var(--chip);
    overflow: hidden;
  }
  .fill {
    display: block;
    height: 100%;
    border-radius: 4px;
    background: var(--acc);
  }
  .pat b {
    text-align: right;
  }
  .none {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
</style>
