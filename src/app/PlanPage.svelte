<script lang="ts">
import { isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { relevant } from '../core/calendar/progress';
import type { Suggestion } from '../core/calendar/suggest';
import { dayItems } from '../core/calendar/week';
import type { Workout } from '../core/timer/model';
import type { PlannedWorkout } from '../core/workout/plan';
import { CAL, dayOfMonth, ED, EX, FAMILY_LABEL, FIT } from '../i18n/de';
import { CATALOG } from './catalog';
import DayButtons from './DayButtons.svelte';
import { historyLog } from './history.svelte';
import PatternOverview from './PatternOverview.svelte';
import { plans } from './plans.svelte';
import { averageOf, dayLoadOf, expectedLoadOf, neighboursOf, progressOf, volumeOf } from './progress.svelte';
import { type Route, router } from './router.svelte';
import SuggestText from './SuggestText.svelte';
import { openIn, picksFor, weekSuggestions } from './suggest.svelte';
import { currentDay } from './today.svelte';
import BackBar from './ui/BackBar.svelte';
import Icon from './ui/Icon.svelte';
import LoadBar from './ui/LoadBar.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import { undo } from './undo.svelte';
import VolumeFacts from './VolumeFacts.svelte';
import WeekLoad from './WeekLoad.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

// Woche planen (Entwurf KW-Planen, E-095, E-096, E-142, E-143): „+“ öffnet die Auswahl mit „Passt in die Woche“
// (E-218) und allen Workouts, freie Tage zeigen einen Vorschlag (E-217); es landet eine Kopie auf dem Tag (E-061). Ein Chip antippen
// verschiebt oder entfernt den Plan.
interface Props {
  date: string;
}
let { date }: Props = $props();

const today = $derived(currentDay.iso);
const days = $derived(weekDays(date));
const kw = $derived(isoWeek(date));
let picking = $state.raw<{ day: string; label: string; proposal: Suggestion | undefined } | undefined>();
let moving = $state<PlannedWorkout | undefined>();
let error = $state('');

const saved = $derived(own.list.filter((w) => w.status === 'saved'));
/** Belastung je Tag, alle Tage im selben Maßstab (E-214): So sieht man harte und leichte Tage. */
const loads = $derived(days.map(dayLoadOf));
const hardest = $derived(Math.max(...loads.map((l) => l.done + l.planned)));
const rows = $derived(progressOf(date, 1));
const overview = $derived(relevant(rows));
const open = $derived(openIn(date).map((f) => FAMILY_LABEL[f]));
/** Je freiem Tag höchstens einer; zählt nirgends mit, bis er eingeplant ist. */
const proposed = $derived(weekSuggestions(date));
const suggestions = $derived(picking ? picksFor(picking.day, picking.proposal) : []);
/** Gewählter Reiter; ohne Wahl die Vorschläge, sobald es welche gibt (auch wenn die Bibliothek erst danach lädt, B-084). */
let chosen = $state<'suggest' | 'all' | undefined>();
const tab = $derived(chosen ?? (suggestions.length ? 'suggest' : 'all'));

function choose(day: string, label: string, proposal: Suggestion | undefined) {
  chosen = undefined;
  picking = { day, label, proposal };
}

async function move(p: PlannedWorkout, day: string) {
  moving = undefined;
  try {
    await plans.move(p, day);
  } catch (e) {
    error = `${CAL.saveError} ${String(e)}`;
  }
}

const week: Route = $derived({ tab: 'kalender', view: 'woche', date });
const back = () => router.back(week);
/** Als Startansicht des Kalenders gibt es davor keine Woche: Fertig führt dorthin (E-199). */
const finish = () => (router.fromTab ? router.replace(week) : back());

function pick(w: Workout) {
  const day = picking?.day;
  picking = undefined;
  if (day) void plan(w, day);
}

async function plan(w: Workout, day: string) {
  try {
    await plans.add(w, day);
  } catch (e) {
    error = `${CAL.saveError} ${String(e)}`;
  }
}

async function remove(p: PlannedWorkout) {
  moving = undefined;
  try {
    await plans.remove(p.id);
    undo.offer(CAL.removed(p.workout.name), () => plans.restore(p));
  } catch (e) {
    error = `${CAL.saveError} ${String(e)}`;
  }
}
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={{ label: CAL.finish, onclick: finish }} />
  <div>
    <h1 class="title">{CAL.planTitle(kw.week)}</h1>
    <p class="page-sub">{CAL.planHint}</p>
  </div>
  {#if error}<p class="error" role="alert">{error}</p>{/if}

  <VolumeFacts volume={volumeOf(date, 1)} />
  <WeekLoad volume={volumeOf(date, 1)} average={averageOf(date, 'load')} />
  {#if overview.length}<section class="card"><PatternOverview rows={overview} /></section>{/if}

  <ul class="days">
    {#each days as d, i (d)}
      {const label = $derived(CAL.dayHead(d, i, d === today))}
      {const items = $derived(dayItems(d, plans.list, historyLog.list))}
      {const s = $derived(proposed.get(d))}
      {const l = $derived(loads[i] ?? { done: 0, planned: 0 })}
      <li class={['card day', { today: d === today, free: !s && !items.length }]}>
        <span class="dlabel"><span class="wd">{CAL.weekday(i)}</span><span class="num">{dayOfMonth(d)}.</span></span>
        <div class="chips">
          {#if s}
            <div class="proposal">
              <button class="what" onclick={() => choose(d, label, s)}><span class="kicker">{FIT.suggestion}</span><SuggestText {s} day={d} /></button>
              <button class="chip accept" aria-label={FIT.acceptFor(s.item.workout.name, label)} onclick={() => plan(s.item.workout, d)}>{FIT.accept}</button>
            </div>
          {/if}
          {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
            {#if it.kind === 'done'}
              <span class="chip done"><span class="name">{it.workout.name || ED.untitled}</span><Icon name="check" size={16} /></span>
            {:else}
              <button class="chip planned" onclick={() => (moving = it.plan)}><span class="name">{it.workout.name || ED.untitled}</span></button>
            {/if}
          {/each}
          {#if l.done + l.planned}
            {const text = $derived(CAL.dayLoad(l.done, l.planned))}
            <div class="load"><LoadBar {...l} scale={hardest} /><span class="sr">{CAL.dayLoadSpoken(text)}</span><span aria-hidden="true">{text}</span></div>
          {/if}
        </div>
        <button class="add" aria-label="{CAL.add} · {label}" onclick={() => choose(d, label, s)}>
          <Icon name="plus" size={20} />
        </button>
      </li>
    {/each}
  </ul>
</main>

{#if picking}
  <Sheet title={CAL.pickTitle(picking.label)} onclose={() => (picking = undefined)}>
    {#each neighboursOf(picking.day) as n (n.side)}<p class="open">{CAL.neighbour(n)}</p>{/each}
    <Segmented
      label={CAL.pickTitle(picking.label)}
      options={[
        { value: 'suggest', label: CAL.suggest },
        { value: 'all', label: CAL.all },
      ]}
      value={tab}
      onchange={(v) => (chosen = v)}
    />
    {#if tab === 'suggest'}
      <p class="open">{open.length ? CAL.openPatterns(open.join(', ')) : CAL.noOpen}</p>
      {#each suggestions as sg (sg.item.workout.id)}
        <button class="sug" onclick={() => pick(sg.item.workout)}>
          <span class="top"
            >{#if sg === picking.proposal}<span class="kicker">{FIT.suggestion}</span>{/if}<b>{sg.item.workout.name}</b><small>{CAL.withLoad(ED.estimate(sg.item.sec), expectedLoadOf(sg.item.workout))}</small></span>
          <span class="fams">
            {#each sg.item.families as f (f)}
              <span class={['chip', { hit: sg.open.includes(f) }]}>{FAMILY_LABEL[f]}</span>
            {/each}
          </span>
        </button>
      {:else}
        <p class="open">{CAL.noFit}</p>
      {/each}
    {:else}
      <WorkoutList catalog={CATALOG} own={saved} onstart={pick} />
    {/if}
  </Sheet>
{/if}

{#if moving}
  {const p = $derived(moving)}
  <Sheet title={p.workout.name || ED.untitled} onclose={() => (moving = undefined)}>
    <h3>{CAL.move}</h3>
    <DayButtons {days} taken={p.date} onpick={(day) => move(p, day)} />
    <button class="pill outline danger" onclick={() => remove(p)}>{CAL.remove}</button>
  </Sheet>
{/if}

<style>
  .title {
    margin: 0;
    font-size: 22px;
    font-weight: 800;
  }
  .days {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .day {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-height: 64px;
    padding: 8px 12px 8px 16px;
  }
  .day.today {
    box-shadow: inset 0 0 0 2px var(--acc);
  }
  .dlabel {
    padding-top: 2px;
    width: 36px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
  }
  .wd {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
  }
  .num {
    font-size: 16px;
    font-weight: 800;
  }
  .chips {
    flex: 1;
    min-width: 0;
    min-height: 40px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .proposal {
    position: relative;
    flex: 1;
    min-width: 0;
    padding: 8px 14px 12px;
    border: 1.5px dashed var(--acc);
    border-radius: 18px;
  }
  .what {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding: 0;
    text-align: left;
  }
  .kicker {
    font-size: 12px;
    font-weight: 700;
    color: var(--acc-ink);
  }
  /* In der Zeile von „Vorschlag“, damit der Kasten flach bleibt. Nur Umriss: Die helle Fläche gehört Geplantem (E-234). */
  .proposal .kicker {
    line-height: 32px;
  }
  .accept {
    position: absolute;
    top: 8px;
    right: 8px;
    border: 1.5px solid var(--line2);
    background: none;
    color: var(--acc-ink);
    font-weight: 750;
  }
  /* 48 px Tippfläche nach oben: Darunter steht der Name, der öffnet das Blatt (B-179). */
  .accept::after {
    inset: -17.5px 0 -1.5px;
  }
  .load {
    flex-basis: 100%;
    display: grid;
    grid-template-columns: 1fr minmax(48px, auto);
    align-items: center;
    gap: 8px;
    font-size: 12px;
    font-weight: 700;
    text-align: right;
    color: var(--ink2);
  }
  .chips .chip {
    max-width: 100%;
  }
  .chip .name {
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .chip.planned {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
  .chip.done {
    color: var(--ink2);
  }
  .chip.done :global(svg) {
    color: var(--done-ink);
  }
  /* Symbolknopf 40 px sichtbar, Tippfläche 48 px (E-097). */
  .add {
    position: relative;
    width: 40px;
    height: 40px;
    flex-shrink: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    background: var(--chip);
    color: var(--acc-ink);
  }
  .add::after {
    content: "";
    position: absolute;
    inset: -4px;
  }
  /* Leerer Tag: Hier gibt es nur das Hinzufügen, also gehört die ganze Karte dazu (E-233). */
  .day.free {
    position: relative;
  }
  .free .add {
    position: static;
  }
  .free .add::after {
    inset: 0;
    border-radius: var(--r-card);
  }
  h3 {
    margin: 0 0 -4px;
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
  }
  .open {
    margin: 0;
    font-size: 13px;
    color: var(--ink2);
  }
  .sug {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px;
    border-radius: var(--r-card);
    background: var(--bg);
    text-align: left;
    color: var(--ink);
  }
  .sug .top {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 16px;
  }
  .sug small {
    font-size: 13px;
    font-weight: 700;
    color: var(--ink2);
    white-space: nowrap;
  }
  .fams {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .fams .chip.hit {
    background: var(--acc-soft);
    color: var(--acc-ink);
  }
</style>
