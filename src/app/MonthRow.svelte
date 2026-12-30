<script lang="ts">
import { weekStart } from '../core/calendar/dates';
import { unitsOf } from '../core/calendar/goals';
import type { MonthWeek } from '../core/calendar/week';
import { PATTERN_FAMILIES } from '../core/library/exercise';
import { CAL, dayOfMonth, GOALS, num } from '../i18n/de';
import DayMarks from './DayMarks.svelte';
import { aims } from './pauses.svelte';
import { volumeOf } from './progress.svelte';
import Icon from './ui/Icon.svelte';

// Eine Woche im Monat (E-309): ATP-Name, Einheiten und Minuten gegen das Ziel, darunter die sieben Tage. Alles gilt für die ganze Woche,
// auch für ihre Tage in einem Nachbarmonat; gezählt wird wie in der Woche (P-16).
interface Props {
  week: MonthWeek;
  today: string;
  onopen: () => void;
}
let { week, today, onopen }: Props = $props();

const current = $derived(weekStart(today) === week.start);
const volume = $derived(volumeOf(week.start, 1));
const aim = $derived(aims(week.start));

interface Part {
  /** Gemachtes, kräftig. */
  readonly value?: string;
  readonly text: string;
  readonly reached?: boolean;
}
const part = (done: number, goal: number | undefined, unit: string): Part => ({
  value: num(done),
  text: `${goal ? `/${num(goal)}` : ''} ${unit}`,
  reached: !!goal && done >= goal,
});

/** Ohne Einheiten und Minuten bleiben die Muster, sonst sähe die Woche aus wie ohne Ziel (B-332). */
const patterns = $derived([...PATTERN_FAMILIES].filter((f) => unitsOf(aim?.patterns[f]) && !aim?.paused?.includes(f)).length);
const target = $derived(
  volume.goal.units || volume.goal.minutes ? GOALS.short(volume.goal) : patterns ? GOALS.shortPatterns(patterns) : undefined,
);

const parts = $derived.by((): Part[] => {
  const { done, planned, goal } = volume;
  const open = planned.units ? [{ text: CAL.planCount(planned.units) }] : [];
  // Vor der Woche steht nur, was sie werden soll; „0/5“ sähe nach verpasst aus.
  if (week.start > today && !done.units) return [...(target ? [{ text: target }] : []), ...open];
  if (!done.units && !goal.units && !goal.minutes) return target ? [{ text: target }, ...open] : open;
  return [part(done.units, goal.units, CAL.units(goal.units ?? done.units)), part(done.minutes, goal.minutes, CAL.min), ...open];
});
</script>

<button class={['week', { current }]} onclick={onopen} aria-current={current ? 'date' : undefined}>
  <span class="head"><small>{CAL.kw(week.week)}</small>{#if aim?.atp}{' '}<b>{aim.atp}</b>{/if}</span>
  {#if parts.length}
    <span class="facts">
      {#each parts as p, i (i)}{' '}<span class="part"><span>{#if p.value}<b>{p.value}</b>{/if}{p.text}</span>{#if p.reached}<Icon name="check" size={16} /><span class="sr">{` ${CAL.reached}`}</span>{/if}{i < parts.length - 1 ? ' ·' : ''}</span>{/each}
    </span>
  {/if}
  <span class="days" aria-hidden="true">
    {#each week.days as d (d.date)}
      <span class={['cell', { out: !d.inMonth }]}>
        <span class={['n', { today: d.date === today }]}>{dayOfMonth(d.date)}</span>
        <DayMarks marks={d.marks} wide />
      </span>
    {/each}
  </span>
</button>

<style>
  .week {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 8px 0;
    border-radius: 18px;
    color: var(--ink);
    text-align: left;
  }
  .current {
    background: var(--acc-soft);
  }
  .head,
  .facts {
    padding: 0 12px;
  }
  .head {
    display: flex;
    align-items: baseline;
    gap: 8px;
    font-size: 14px;
  }
  .head small {
    flex-shrink: 0;
    font-size: 12px;
    font-weight: 700;
  }
  .head b {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-weight: 750;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 0 4px;
    font-size: 13px;
    color: var(--ink2);
  }
  /* Umbruch nur am Punkt (P-12). */
  .part {
    display: inline-flex;
    align-items: center;
    white-space: pre;
  }
  .part b {
    font-weight: 750;
    color: var(--ink);
  }
  .days {
    display: grid;
    grid-template-columns: repeat(7, 1fr);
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
  .out {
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
</style>
