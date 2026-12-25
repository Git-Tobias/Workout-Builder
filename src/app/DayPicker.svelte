<script lang="ts">
import { addDays, isoWeek, weekDays, weekStart } from '../core/calendar/dates';
import { dayItems } from '../core/calendar/week';
import { CAL, ED } from '../i18n/de';
import DayLoad from './DayLoad.svelte';
import { historyLog } from './history.svelte';
import { plans } from './plans.svelte';
import { dayLoadOf } from './progress.svelte';
import { currentDay } from './today.svelte';
import DayCell from './ui/DayCell.svelte';
import DoneMark from './ui/DoneMark.svelte';
import PrevNext from './ui/PrevNext.svelte';

// Wochenliste, um ein Workout auf einen Tag zu legen (E-237, E-238): je Tag, was dort schon liegt, mit Belastung. Vergangene Tage sind kein Ziel.
interface Props {
  /** Hier liegt es bisher; die Liste beginnt mit dieser Woche. */
  from?: string;
  onpick: (day: string) => void;
}
let { from, onpick }: Props = $props();

const uid = $props.id();
const today = $derived(currentDay.iso);
const thisWeek = $derived(weekStart(today));
/** Mit den Pfeilen gewählte Woche. */
let chosen = $state<string | undefined>();
const start = $derived(chosen ?? weekStart(from && from >= today ? from : today));
const days = $derived(
  weekDays(start).map((date, i) => ({
    date,
    label: CAL.dayHead(date, i, date === today),
    names: dayItems(date, plans.list, historyLog.list).map((it) => ({ done: it.kind === 'done', name: it.workout.name || ED.untitled })),
    load: dayLoadOf(date),
  })),
);
const hardest = $derived(Math.max(...days.map((d) => d.load.done + d.load.planned)));
</script>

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
      {#if d.date < today || d.date === from}
        <div class={['row', { past: d.date < today }]}>
          {@render content(d)}
          {#if d.date === from}<span class="here">{CAL.here}</span>{/if}
        </div>
      {:else}
        <button class="row" aria-label={CAL.moveTo(d.label)} aria-describedby="{uid}-{d.date}" onclick={() => onpick(d.date)}>
          {@render content(d)}
          <span class="chip act">{CAL.toHere}</span>
        </button>
      {/if}
    </li>
  {/each}
</ul>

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
  .act {
    flex: none;
    min-width: 76px;
  }
  .here {
    font-size: 14px;
    font-weight: 750;
    text-align: center;
    color: var(--acc-ink);
  }
</style>
