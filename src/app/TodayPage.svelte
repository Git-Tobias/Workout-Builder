<script lang="ts">
import { isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { type DayItem, dayItems, familiesOf, patternCounter } from '../core/calendar/week';
import type { Workout } from '../core/timer/model';
import { CAL, ED, FAMILY_LABEL, longDate, NAV, TODAY } from '../i18n/de';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import ResumeCard from './ResumeCard.svelte';
import type { Resumable } from './resumable';
import { router } from './router.svelte';
import { currentDay } from './today.svelte';
import DoneMark from './ui/DoneMark.svelte';
import Icon from './ui/Icon.svelte';

// Heute (Entwurf M-Heute, E-096, E-142): was heute geplant oder gemacht ist, darunter der Wochenblock,
// der in die Kalender-Woche führt.
interface Props {
  resumable: Resumable | undefined;
  onresume: () => void;
  ondiscard: () => void;
}
let { resumable, onresume, ondiscard }: Props = $props();

const today = $derived(currentDay.iso);
const count = $derived(patternCounter(library.exercises));
const items = $derived(dayItems(today, plans.list, historyLog.list));
const week = $derived(weekDays(today).flatMap((d) => dayItems(d, plans.list, historyLog.list)));
const weekDone = $derived(week.filter((i) => i.kind === 'done').length);
const weekPlanned = $derived(week.filter((i) => i.kind === 'planned').length);

const meta = (it: DayItem) =>
  familiesOf(it, count)
    .slice(0, 3)
    .map((f) => FAMILY_LABEL[f])
    .join(' · ');
</script>

<main class="page">
  <h1 class="page-title">{NAV.today}</h1>
  <p class="page-sub">{longDate(today)}</p>
  {#if resumable}<ResumeCard {...resumable} {onresume} {ondiscard} />{/if}

  {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
    {#if it.kind === 'done'}
      <button class="card done" aria-label={CAL.open(it.workout.name)} onclick={() => router.go({ tab: 'kalender', view: 'ergebnis', id: it.entry.id })}>
        <span class="text">
          <span class="kicker">{CAL.done}</span>
          <span class="dname">{it.workout.name || ED.untitled}</span>
          <span class="meta">{meta(it)}</span>
        </span>
        <DoneMark />
      </button>
    {:else}
      <section class="card today planned">
        <p class="kicker">{CAL.planned}</p>
        <h2>{it.workout.name || ED.untitled}</h2>
        <p class="meta">{meta(it)}</p>
        <button class="pill solid" onclick={() => router.go({ tab: 'start', view: 'briefing', id: it.plan.id })}>
          <Icon name="play" />
          {ED.briefingStart}
        </button>
      </section>
    {/if}
  {:else}
    <section class="card today">
      <h2>{TODAY.nothingPlanned}</h2>
      <div class="pair">
        <button class="pill outline" onclick={() => router.go({ tab: 'kalender', view: 'planen', date: today })}>{TODAY.planWeek}</button>
        <button class="pill solid" onclick={() => router.go({ tab: 'start', view: 'main' })}>{TODAY.choose}</button>
      </div>
    </section>
  {/each}

  <button class="card weekblock" onclick={() => router.go({ tab: 'kalender', view: 'woche' })}>
    <span class="text">
      <span class="wname">{TODAY.week(isoWeek(today).week, goals.get(weekStart(today))?.atp)}</span>
      <span class="meta">{TODAY.weekDone(weekDone, weekPlanned)}</span>
    </span>
    <Icon name="right" />
  </button>
</main>

<style>
  .today {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .kicker {
    margin: 0;
    font-size: 13px;
    font-weight: 700;
    color: var(--acc-ink);
    text-transform: uppercase;
    letter-spacing: 0.4px;
  }
  h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 750;
  }
  .meta {
    margin: 0;
    font-size: 14px;
    color: var(--ink2);
  }
  .today .pill {
    margin-top: 4px;
  }
  /* Geplant = Akzent-Fläche (E-093), die Taste darauf weiß. */
  .planned {
    background: var(--acc);
    color: var(--on-acc);
  }
  .planned :is(.kicker, .meta) {
    color: var(--on-acc2);
  }
  .planned .pill {
    background: var(--on-acc);
    color: var(--acc);
  }
  /* Gemacht bleibt ruhig: nur der Haken rechts ist grün (E-179); die ganze Karte öffnet das Ergebnis (E-180). */
  .done {
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    color: var(--ink);
  }
  .done .text {
    gap: 8px;
  }
  .done .kicker {
    color: var(--ink2);
  }
  .dname {
    font-size: 22px;
    font-weight: 750;
  }
  .pair {
    display: flex;
    gap: 10px;
  }
  .pair .pill {
    flex: 1;
  }
  .weekblock {
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    color: var(--ink);
  }
  .weekblock > :global(svg) {
    color: var(--ink2);
  }
  .text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .wname {
    font-size: 18px;
    font-weight: 750;
  }
</style>
