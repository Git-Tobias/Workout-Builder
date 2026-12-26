<script lang="ts">
import { weekStart } from '../core/calendar/dates';
import { type MonthWeek, monthWeeks } from '../core/calendar/week';
import { CAL, dayOfMonth, num } from '../i18n/de';
import CalendarTabs from './CalendarTabs.svelte';
import { historyLog } from './history.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import PrevNext from './ui/PrevNext.svelte';
import { swipe } from './ui/swipe';

// Kalender-Monat (Entwurf KW-Monat, E-095, E-143): Wochenzeilen mit Gemachtem und Geplantem; eine Woche
// antippen öffnet sie.
interface Props {
  date: string;
}
let { date }: Props = $props();

const today = $derived(currentDay.iso);
const weeks = $derived(monthWeeks(date, plans.list, historyLog.list, today));
const done = $derived(weeks.reduce((n, w) => n + w.done, 0));
const planned = $derived(weeks.reduce((n, w) => n + w.planned, 0));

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

<main class="page" {@attach swipe(shift)}>
  <div>
    <h1 class="page-title">{CAL.monthName(date)}</h1>
    <div class="sub">
      <p class="page-sub">{CAL.monthSub(date, done, planned)}</p>
      {#if date.slice(0, 7) !== today.slice(0, 7)}<button class="chip act" onclick={() => router.replace({ tab: 'kalender', view: 'monat', date: today })}>{CAL.toToday}</button>{/if}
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
      <button
        class={['row week', { current: weekStart(today) === w.start }]}
        onclick={() => openWeek(w)}
        aria-current={weekStart(today) === w.start ? 'date' : undefined}
      >
        <span class="sr">{CAL.weekRow(w.week, w.done, w.planned)}</span>
        <span class="kw" aria-hidden="true"
          ><span>{CAL.kw(w.week)}</span>{#if w.done || w.planned}<b>{num(w.done)}{#if w.planned}<i>{' '}+{num(w.planned)}</i>{/if}</b>{/if}</span
        >
        {#each w.days as d (d.date)}
          <span class={['cell', { out: !d.inMonth }]} aria-hidden="true">
            <span class={['n', { today: d.date === today }]}>{dayOfMonth(d.date)}</span>
            <span class="bar {d.inMonth ? (d.mark ?? '') : ''}"></span>
          </span>
        {/each}
      </button>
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
  /* Tage der Nachbarmonate: leiser, aber lesbar. */
  .cell.out {
    font-weight: 500;
    color: var(--ink2);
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
</style>
