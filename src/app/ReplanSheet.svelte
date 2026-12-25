<script lang="ts">
import { addDays, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { dayItems } from '../core/calendar/week';
import type { PlannedWorkout } from '../core/workout/plan';
import { CAL, ED, planDay } from '../i18n/de';
import DayLoad from './DayLoad.svelte';
import { historyLog } from './history.svelte';
import { plans } from './plans.svelte';
import { dayLoadOf } from './progress.svelte';
import { currentDay } from './today.svelte';
import DayCell from './ui/DayCell.svelte';
import DoneMark from './ui/DoneMark.svelte';
import PrevNext from './ui/PrevNext.svelte';
import Sheet from './ui/Sheet.svelte';
import { undo } from './undo.svelte';

// Umplanen (E-237): die Woche als Blatt über Briefing oder Planen. Ein Tipp auf einen Tag legt das Workout dorthin.
interface Props {
  plan: PlannedWorkout;
  onclose: () => void;
  /** Aus dem Plan genommen; das Briefing gibt es dann nicht mehr. */
  onremoved?: () => void;
}
let { plan, onclose, onremoved = onclose }: Props = $props();

const uid = $props.id();
const today = $derived(currentDay.iso);
const thisWeek = $derived(weekStart(today));
/** Gewählte Woche; ohne Wahl die des Plans. Vergangene Tage sind kein Ziel, also nie eine vor der aktuellen. */
let chosen = $state<string | undefined>();
const missed = $derived(plan.date < today);
const start = $derived(chosen ?? weekStart(missed ? today : plan.date));
const days = $derived(
  weekDays(start).map((date, i) => ({
    date,
    label: CAL.dayHead(date, i, date === today),
    names: dayItems(date, plans.list, historyLog.list).map((it) => ({ done: it.kind === 'done', name: it.workout.name || ED.untitled })),
    load: dayLoadOf(date),
  })),
);
const hardest = $derived(Math.max(...days.map((d) => d.load.done + d.load.planned)));
let error = $state('');

/** Scheitert es, steht der Grund im offenen Blatt (P-19). */
async function attempt(act: () => Promise<void>) {
  error = '';
  try {
    await act();
  } catch (e) {
    error = `${CAL.saveError} ${String(e)}`;
  }
}

function move(day: string) {
  const p = plan;
  return attempt(async () => {
    await plans.move(p, day);
    onclose();
    undo.offer(CAL.movedTo(planDay(day)), () => plans.move(p, p.date));
  });
}

function remove() {
  const p = plan;
  return attempt(async () => {
    await plans.remove(p.id);
    onremoved();
    undo.offer(CAL.removed(p.workout.name), () => plans.restore(p));
  });
}
</script>

<Sheet title={plan.workout.name || ED.untitled} {onclose}>
  <div class="week">
    <div>
      <h3>{CAL.weekHead(isoWeek(start).week, start === thisWeek)}</h3>
      <p class="page-sub">{CAL.range(start, addDays(start, 6))}</p>
    </div>
    <PrevNext
      prevLabel={CAL.prev}
      nextLabel={CAL.next}
      first={start <= thisWeek}
      onprev={() => (chosen = addDays(start, -7))}
      onnext={() => (chosen = addDays(start, 7))}
    />
  </div>

  <ul>
    {#each days as d (d.date)}
      <li>
        {#if d.date < today || d.date === plan.date}
          <div class={['row', { past: d.date < today }]}>
            {@render content(d)}
            {#if d.date === plan.date}<span class="here">{CAL.here}</span>{/if}
          </div>
        {:else}
          <button class="row" aria-label={CAL.moveTo(d.label)} aria-describedby="{uid}-{d.date}" onclick={() => move(d.date)}>
            {@render content(d)}
            <span class="go">{CAL.toHere}</span>
          </button>
        {/if}
      </li>
    {/each}
  </ul>

  {#if error}<p class="error" role="alert">{error}</p>{/if}
  <button class="pill outline danger" onclick={remove}>{CAL.remove}</button>
</Sheet>

{#snippet content(d: (typeof days)[number])}
  <DayCell date={d.date} today={d.date === today} />
  <span class="what" id="{uid}-{d.date}">
    {#each d.names as n, i (i)}
      <span class="item"><span class="name">{n.name}</span>{#if n.done}<DoneMark size={16} /><span class="sr">{CAL.done}</span>{/if}</span>
    {:else}
      <span class="free">{CAL.free}</span>
    {/each}
    {#if d.load.done + d.load.planned}<DayLoad {...d.load} scale={hardest} />{/if}
  </span>
{/snippet}

<style>
  .week {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 750;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  .row {
    width: 100%;
    min-height: 56px;
    padding: 6px 0;
    display: flex;
    align-items: center;
    gap: 12px;
    text-align: left;
    color: var(--ink);
  }
  .past {
    color: var(--ink2);
  }
  .past :global(.bar) {
    opacity: 0.6;
  }
  .what {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 14px;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 4px;
    font-weight: 700;
  }
  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .free {
    color: var(--ink2);
  }
  /* Gleich breit, damit „bisher“ und „Hierhin“ untereinander stehen. */
  .here,
  .go {
    flex: none;
    min-width: 76px;
    font-size: 14px;
    font-weight: 750;
    text-align: center;
    color: var(--acc-ink);
  }
  /* Umriss wie „Einplanen“ (E-234); antippbar ist die ganze Zeile. */
  .go {
    padding: 0 12px;
    line-height: 30px;
    border: 1.5px solid var(--line2);
    border-radius: 999px;
  }
</style>
