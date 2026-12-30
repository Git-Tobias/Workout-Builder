<script lang="ts">
import { weekStart } from '../core/calendar/dates';
import { type MonthWeek, monthOf } from '../core/calendar/week';
import { CAL, GOALS, MESO } from '../i18n/de';
import CalendarHead from './CalendarHead.svelte';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import MesoSheet from './MesoSheet.svelte';
import MonthRow from './MonthRow.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import Icon from './ui/Icon.svelte';
import { swipe } from './ui/swipe';

// Kalender-Monat (Entwurf KW-Monat, E-095, E-143, E-309): je Woche eine Taste mit ATP-Name, Zahlen und Tagen; antippen öffnet sie.
interface Props {
  date: string;
}
let { date }: Props = $props();

const today = $derived(currentDay.iso);
const month = $derived(monthOf(date, plans.list, historyLog.list, today));

let naming = $state(false);

const show = (d: string) => router.replace({ tab: 'kalender', view: 'monat', date: d });

/** Ein Monat weiter oder zurück; der Tag wird der Erste, damit es keinen 31. Februar gibt. */
function shift(n: number) {
  const y = Number(date.slice(0, 4));
  const m = Number(date.slice(5, 7)) - 1 + n;
  const d = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  show(d);
}

/** Ab dieser Woche, in einem anderen Monat ab seiner ersten. */
const planGoals = () =>
  router.go({ tab: 'kalender', view: 'ziele', date: date.slice(0, 7) === today.slice(0, 7) ? today : `${date.slice(0, 7)}-01` });

/** In der Woche von heute landet man auf heute, sonst auf dem ersten Tag mit einem Workout, ohne eines auf Montag (E-180). */
function openWeek(w: MonthWeek) {
  const day = weekStart(today) === w.start ? today : (w.days.find((d) => d.marks.length)?.date ?? w.start);
  router.go({ tab: 'kalender', view: 'woche', date: day });
}
</script>

<main class="page broad" {@attach swipe(shift)}>
  <CalendarHead
    view="monat"
    {date}
    title={CAL.monthName(date)}
    ontoday={date.slice(0, 7) === today.slice(0, 7) ? undefined : () => show(today)}
    arrows={{ prevLabel: CAL.prevMonth, nextLabel: CAL.nextMonth, onprev: () => shift(-1), onnext: () => shift(1) }}
  >
    {CAL.monthSub(date, month.done, month.planned)}
  </CalendarHead>

  <section class="card grid">
    <div class="labels" aria-hidden="true">
      {#each [0, 1, 2, 3, 4, 5, 6] as i (i)}<span>{CAL.weekday(i)}</span>{/each}
    </div>
    {#each month.weeks as w (w.start)}
      <MonthRow week={w} {today} onopen={() => openWeek(w)} />
    {/each}
  </section>
  <button class="pill solid" onclick={planGoals}>{GOALS.plan}</button>
  <button class="pill outline" disabled={goals.status !== 'ready'} onclick={() => (naming = true)}><Icon name="plus" size={20} />{MESO.title}</button>
</main>

{#if naming}<MesoSheet onclose={() => (naming = false)} />{/if}

<style>
  .grid {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 12px 8px;
  }
  .labels {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
    text-align: center;
    padding-bottom: 4px;
  }
</style>
