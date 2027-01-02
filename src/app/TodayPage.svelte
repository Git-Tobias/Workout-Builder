<script lang="ts">
import { isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { counted, type DayItem, dayItems, familiesOf, isMissed } from '../core/calendar/week';
import type { Workout } from '../core/timer/model';
import { CAL, countedNames, ED, NAV, TODAY } from '../i18n/de';
import { counter } from './counted.svelte';
import FitCard from './FitCard.svelte';
import { goals } from './goals.svelte';
import { historyLog } from './history.svelte';
import PauseNews from './PauseNews.svelte';
import { plans } from './plans.svelte';
import ResumeCard from './ResumeCard.svelte';
import type { Resumable } from './resumable';
import { router } from './router.svelte';
import { todayFit } from './suggest.svelte';
import { currentDay } from './today.svelte';
import DoneMark from './ui/DoneMark.svelte';
import Icon from './ui/Icon.svelte';
import PageHead from './ui/PageHead.svelte';
import Parts from './ui/Parts.svelte';

// Heute (Entwurf M-Heute, E-096, E-142): was heute geplant oder gemacht ist, sonst was passt (E-217), darunter der Wochenblock,
// der in die Kalender-Woche führt.
interface Props {
  resumable: Resumable | undefined;
  onresume: () => void;
  ondiscard: () => void;
}
let { resumable, onresume, ondiscard }: Props = $props();

const today = $derived(currentDay.iso);
const items = $derived(dayItems(today, plans.list, historyLog.list));
/** Was heute zählt: Ein Warm-up für etwas anderes lässt die Vorschläge stehen (E-339). */
const main = $derived(counted(items));
let tapped = $state(false);
const all = $derived(weekDays(today).flatMap((d) => dayItems(d, plans.list, historyLog.list)));
const week = $derived(counted(all));
const weekDone = $derived(week.filter((i) => i.kind === 'done').length);
const weekMissed = $derived(week.filter((i) => isMissed(i, today)).length);
const weekPlanned = $derived(week.length - weekDone - weekMissed);

const meta = (it: DayItem) => countedNames(it.workout, familiesOf(it, counter()));
</script>

<main class="page broad">
  <PageHead title={NAV.today} kind="line">
    {#snippet children()}<p class="page-sub"><Parts text={TODAY.day(today, items.length === 0)} /></p>{/snippet}
  </PageHead>
  <div class="cols">
    <div>
      {#if resumable}<ResumeCard {...resumable} {onresume} {ondiscard} />{/if}
      <PauseNews />

      {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
        {#if it.kind === 'done'}
          <button class="card done" onclick={() => router.go({ tab: 'kalender', view: 'ergebnis', id: it.entry.id })}>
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
      {/each}
      {#if main.every((it) => it.kind === 'done')}
        {#if todayFit.wants(main.length)}
          <FitCard focus={tapped} />
        {:else}
          <button class="pill outline another" onclick={() => ((tapped = true), todayFit.ask(main.length))}>{TODAY.another}</button>
        {/if}
      {/if}
    </div>
    <div>
      <button class="card weekblock" onclick={() => router.go({ tab: 'kalender', view: 'woche' })}>
        <span class="text">
          <span class="wname">{TODAY.week(isoWeek(today).week, goals.get(weekStart(today))?.atp)}</span>
          <span class="meta">{all.length && !week.length ? TODAY.weekNotCounted : TODAY.weekDone(weekDone, weekPlanned, weekMissed)}</span>
        </span>
        <Icon name="right" />
      </button>
    </div>
  </div>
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
    position: relative;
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
  /* Die Tippfläche der Taste ist die ganze Karte (E-239). */
  .planned .pill::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: var(--r-card);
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
  .another {
    width: 100%;
  }
  .dname {
    font-size: 22px;
    font-weight: 750;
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
