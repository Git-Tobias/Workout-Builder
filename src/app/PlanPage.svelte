<script lang="ts">
import { todayIso } from '../adapters/clock';
import { isoWeek, weekDays } from '../core/calendar/dates';
import { dayItems } from '../core/calendar/week';
import type { Workout } from '../core/timer/model';
import { CAL, ED, EX } from '../i18n/de';
import { CATALOG } from './catalog';
import { historyLog } from './history.svelte';
import { plans } from './plans.svelte';
import { router } from './router.svelte';
import BackBar from './ui/BackBar.svelte';
import Sheet from './ui/Sheet.svelte';
import WorkoutList from './WorkoutList.svelte';
import { workouts as own } from './workouts.svelte';

// Woche planen (Entwurf KW-Planen, E-095, E-096, E-142): Tag antippen, Workout auswählen, es landet als Kopie
// auf dem Tag (E-061). Ziehen und „Passt in die Woche“ folgen im nächsten Schritt.
interface Props {
  date: string;
}
let { date }: Props = $props();

const today = todayIso();
const days = $derived(weekDays(date));
const kw = $derived(isoWeek(date));
let picking = $state<{ day: string; label: string } | undefined>();
let error = $state('');

const back = () => router.back({ tab: 'kalender', view: 'woche', date });

async function pick(w: Workout) {
  const day = picking?.day;
  picking = undefined;
  if (!day) return;
  try {
    await plans.add(w, day);
  } catch (e) {
    error = `${CAL.saveError} ${String(e)}`;
  }
}

async function remove(id: string) {
  try {
    await plans.remove(id);
  } catch (e) {
    error = `${CAL.saveError} ${String(e)}`;
  }
}
</script>

<main class="page">
  <BackBar backLabel={EX.back} onback={back} action={{ label: CAL.finish, onclick: back }} />
  <div>
    <h1 class="title">{CAL.planTitle(kw.week)}</h1>
    <p class="page-sub">{CAL.planHint}</p>
  </div>
  {#if error}<p class="error" role="alert">{error}</p>{/if}

  <ul class="days">
    {#each days as d, i (d)}
      {@const label = CAL.dayHead(d, i, d === today)}
      {@const items = dayItems(d, plans.list, historyLog.list)}
      <li class="card day" class:today={d === today}>
        <span class="dlabel"><span class="wd">{CAL.weekday(i)}</span><span class="num">{Number(d.slice(8))}.</span></span>
        <div class="chips">
          {#each items as it (it.kind === 'done' ? it.entry.id : it.plan.id)}
            {#if it.kind === 'done'}
              <span class="chip done">{it.workout.name || ED.untitled} ✓</span>
            {:else}
              <span class="chip planned">
                {it.workout.name || ED.untitled}
                <button class="x" aria-label={CAL.remove(it.workout.name)} onclick={() => remove(it.plan.id)}>
                  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" /></svg>
                </button>
              </span>
            {/if}
          {/each}
        </div>
        <button class="add" aria-label="{CAL.add} · {label}" onclick={() => (picking = { day: d, label })}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" /></svg>
        </button>
      </li>
    {/each}
  </ul>
</main>

{#if picking}
  <Sheet title={CAL.pickTitle(picking.label)} onclose={() => (picking = undefined)}>
    <WorkoutList catalog={CATALOG} own={own.list.filter((w) => w.status === 'saved')} onstart={pick} />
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
  .chip.planned {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    padding-right: 0;
    background: var(--acc-soft);
    color: var(--acc-ink);
    line-height: 32px;
  }
  .chip.done {
    line-height: 32px;
    color: var(--ink2);
  }
  .x {
    position: relative;
    width: 32px;
    height: 32px;
    display: grid;
    place-items: center;
    border-radius: 50%;
    color: inherit;
  }
  .x::after {
    content: "";
    position: absolute;
    inset: -8px -4px;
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
  .error {
    margin: 0;
    color: var(--err);
    font-size: 14px;
  }
</style>
