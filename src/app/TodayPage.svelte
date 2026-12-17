<script lang="ts">
import { todayIso } from '../adapters/clock';
import { isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { type DayItem, dayItems, familiesWith } from '../core/calendar/week';
import type { Workout } from '../core/timer/model';
import { CAL, ED, FAMILY_LABEL, NAV, TODAY } from '../i18n/de';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import { library } from './library.svelte';
import { plans } from './plans.svelte';
import ResumeCard from './ResumeCard.svelte';
import { router } from './router.svelte';

// Heute (Entwurf M-Heute, E-096, E-142): was heute geplant oder gemacht ist, darunter der Wochenblock,
// der in die Kalender-Woche führt.
interface Props {
  resumable: Workout | undefined;
  onresume: () => void;
  ondiscard: () => void;
}
let { resumable, onresume, ondiscard }: Props = $props();

const today = todayIso();
const date = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
const families = $derived(familiesWith(library.exercises));
const items = $derived(dayItems(today, plans.list, historyLog.list));
const week = $derived(weekDays(today).flatMap((d) => dayItems(d, plans.list, historyLog.list)));
const weekDone = $derived(week.filter((i) => i.kind === 'done').length);
const weekPlanned = $derived(week.filter((i) => i.kind === 'planned').length);

const meta = (it: DayItem) =>
  families(it.workout)
    .slice(0, 3)
    .map((f) => FAMILY_LABEL[f])
    .join(' · ');
</script>

<main class="page">
  <h1 class="page-title">{NAV.today}</h1>
  <p class="page-sub">{date}</p>
  {#if resumable}<ResumeCard workout={resumable} {onresume} {ondiscard} />{/if}

  {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
    <section class="card today">
      <p class="kicker">{it.kind === 'done' ? CAL.done : CAL.planned}</p>
      <h2>{it.workout.name || ED.untitled}</h2>
      <p class="meta">{meta(it)}</p>
      {#if it.kind === 'planned'}
        <button class="pill solid" onclick={() => router.go({ tab: 'start', view: 'briefing', id: it.plan.id })}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          {ED.briefingStart}
        </button>
      {/if}
    </section>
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
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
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
  .weekblock svg {
    color: var(--ink2);
  }
  .text {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .wname {
    font-size: 17px;
    font-weight: 750;
  }
</style>
