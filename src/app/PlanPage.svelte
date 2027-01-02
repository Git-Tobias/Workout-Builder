<script lang="ts">
import { addDays, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import type { Suggestion } from '../core/calendar/suggest';
import { dayItems, isMissed } from '../core/calendar/week';
import type { Workout } from '../core/timer/model';
import type { PlannedWorkout } from '../core/workout/plan';
import { CAL, ED, EX, FAMILY_LABEL, FIT } from '../i18n/de';
import DayLoad from './DayLoad.svelte';
import { historyLog } from './history.svelte';
import { plans } from './plans.svelte';
import { averageOf, dayLoadOf, expectedLoadOf, neighboursOf, volumeOf } from './progress.svelte';
import ReplanSheet from './ReplanSheet.svelte';
import { type Route, router } from './router.svelte';
import SuggestRow from './SuggestRow.svelte';
import SuggestText from './SuggestText.svelte';
import { Saving } from './saving.svelte';
import { openIn, picksFor, weekSuggestions } from './suggest.svelte';
import { currentDay } from './today.svelte';
import BackBar from './ui/BackBar.svelte';
import DayCell from './ui/DayCell.svelte';
import DoneMark from './ui/DoneMark.svelte';
import Icon from './ui/Icon.svelte';
import Period from './ui/Period.svelte';
import Segmented from './ui/Segmented.svelte';
import Sheet from './ui/Sheet.svelte';
import VolumeFacts from './VolumeFacts.svelte';
import WeekLines from './WeekLines.svelte';
import WeekLoad from './WeekLoad.svelte';
import WeekPatterns from './WeekPatterns.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

// Woche planen (Entwurf KW-Planen, E-095, E-096, E-142, E-143): „+“ öffnet die Auswahl mit „Passt in die Woche“
// (E-218) und allen Workouts, freie Tage zeigen einen Vorschlag (E-217); es landet eine Kopie auf dem Tag (E-061). Ein Chip öffnet
// das Umplanen (E-237).
interface Props {
  date: string;
}
let { date }: Props = $props();

const today = $derived(currentDay.iso);
const days = $derived(weekDays(date));
const kw = $derived(isoWeek(date));
let picking = $state.raw<{ day: string; label: string; proposal: Suggestion | undefined } | undefined>();
let moving = $state<PlannedWorkout | undefined>();
const saving = new Saving();

const saved = $derived(own.list.filter((w) => w.status === 'saved'));
/** Belastung je Tag, alle Tage im selben Maßstab (E-214): So sieht man harte und leichte Tage. */
const loads = $derived(days.map(dayLoadOf));
const hardest = $derived(Math.max(...loads.map((l) => l.done + l.planned)));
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

const show = (d: string) => router.replace({ tab: 'kalender', view: 'planen', date: d });
const week: Route = $derived({ tab: 'kalender', view: 'woche', date });
const back = () => router.back(week);
/** Als Startansicht des Kalenders gibt es davor keine Woche: Fertig führt dorthin (E-199). */
const finish = () => (router.fromTab ? router.replace(week) : back());

function pick(w: Workout) {
  const day = picking?.day;
  picking = undefined;
  if (day) void plan(w, day);
}

const plan = (w: Workout, day: string) => saving.once(() => plans.add(w, day), CAL.saveError);
</script>

<main class="page broad">
  <BackBar backLabel={EX.back} title={CAL.planTitle(kw.week)} sub={CAL.range(weekStart(date), addDays(weekStart(date), 6))} onback={back} action={{ label: CAL.finish, onclick: finish }} />
  <div>
    <h1>{CAL.planTitle(kw.week)}</h1>
    <Period
      arrows={{
        prevLabel: CAL.prev,
        nextLabel: CAL.next,
        first: weekStart(date) <= weekStart(today),
        onprev: () => show(addDays(date, -7)),
        onnext: () => show(addDays(date, 7)),
      }}><WeekLines {date} /></Period
    >
    <p class="page-sub">{CAL.planHint}</p>
  </div>
  {#if saving.error}<p class="error" role="alert">{saving.error}</p>{/if}

  <div class="cols">
    <div>
      <VolumeFacts volume={volumeOf(date, 1)} />
      <WeekLoad volume={volumeOf(date, 1)} average={averageOf(date, 'load')} />
      <WeekPatterns {date} />
    </div>
    <div>
      <ul class="days">
        {#each days as d, i (d)}
          {const label = $derived(CAL.dayHead(d, i, d === today))}
          {const items = $derived(dayItems(d, plans.list, historyLog.list))}
          {const s = $derived(proposed.get(d))}
          {const l = $derived(loads[i] ?? { done: 0, planned: 0, unrated: 0 })}
          <li class={['card day', { today: d === today, free: d >= today && !s && !items.length }]}>
            <DayCell date={d} today={d === today} />
            <div class="chips">
              {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
                {#if it.kind === 'done'}
                  <span class="chip done"><span class="name">{it.workout.name || ED.untitled}</span><DoneMark size={16} /></span>
                {:else}
                  <button class={['chip', { planned: d >= today }]} onclick={() => (moving = it.plan)}
                    ><span class="name">{it.workout.name || ED.untitled}</span>{isMissed(it, today) ? ` · ${CAL.missed}` : ''}</button
                  >
                {/if}
              {/each}
              {#if s}
                <div class="proposal">
                  <button class="what" onclick={() => choose(d, label, s)}><span class="kicker">{FIT.suggestion}</span><SuggestText {s} day={d} /></button>
                  <button class="chip act accept" aria-label={FIT.acceptFor(s.item.workout.name, label)} onclick={() => plan(s.item.workout, d)}>{FIT.accept}</button>
                </div>
              {/if}
              {#if l.done + l.planned + l.unrated}
                <div class="load"><DayLoad {...l} scale={hardest} /></div>
              {/if}
            </div>
            {#if d >= today}
              <button class="add" aria-label="{CAL.add} · {label}" onclick={() => choose(d, label, s)}>
                <Icon name="plus" size={20} />
              </button>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  </div>
</main>

{#if picking}
  <Sheet title={CAL.pickTitle(picking.label)} onclose={() => (picking = undefined)}>
    {#each neighboursOf(picking.day) as n (n.side)}<p class="hint">{CAL.neighbour(n)}</p>{/each}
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
      <p class="hint">{open.length ? CAL.openPatterns(open.join(', ')) : CAL.noOpen}</p>
      {#if suggestions.length}
        {const p = $derived(picking)}
        <ul class="card list" aria-label={CAL.suggest}>
          {#each suggestions as sg (sg.item.workout.id)}
            <li><SuggestRow s={sg} day={p.day} proposed={sg === p.proposal} onopen={() => pick(sg.item.workout)} /></li>
          {/each}
        </ul>
      {:else}
        <p class="hint">{CAL.noFit}</p>
      {/if}
    {:else}
      <WorkoutList own={saved} onstart={pick} />
    {/if}
  </Sheet>
{/if}

{#if moving}<ReplanSheet plan={moving} onclose={() => (moving = undefined)} />{/if}

<style>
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
    flex: 1 0 100%;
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
  /* In der Zeile von „Vorschlag“, damit der Kasten flach bleibt (E-234). */
  .proposal .kicker {
    line-height: 32px;
  }
  .accept {
    position: absolute;
    top: 8px;
    right: 8px;
  }
  /* 48 px Tippfläche nach oben: Darunter steht der Name, der öffnet das Blatt (B-180). */
  .accept::after {
    inset: -17.5px 0 -1.5px;
  }
  .load {
    flex-basis: 100%;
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
  .list {
    list-style: none;
    margin: 0;
  }
  .list li + li {
    border-top: 1px solid var(--line);
  }
</style>
