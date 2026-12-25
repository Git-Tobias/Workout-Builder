<script lang="ts">
import { weekdayIndex } from '../core/calendar/dates';
import { CAL, dayOfMonth } from '../i18n/de';
import DayMark from './DayMark.svelte';
import { currentDay } from './today.svelte';

// Eine Taste je Tag, um ein Workout darauf zu legen: verschieben in Planen, einplanen nach langem Drücken (E-228).
interface Props {
  days: readonly string[];
  /** Hier liegt es schon. */
  taken?: string;
  onpick: (day: string) => void;
}
let { days, taken, onpick }: Props = $props();
</script>

<div class="days">
  {#each days as d (d)}
    {const i = $derived(weekdayIndex(d))}
    <button class="pill outline" disabled={d === taken} aria-label={CAL.moveTo(CAL.dayHead(d, i, d === currentDay.iso))} onclick={() => onpick(d)}>
      <span class="day"><span class="wd">{CAL.weekday(i)}</span>{dayOfMonth(d)}.</span>
      <DayMark date={d} />
    </button>
  {/each}
</div>

<style>
  .days {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  .pill {
    flex-direction: column;
    gap: 2px;
    padding-top: 8px;
  }
  .pill:disabled {
    opacity: 0.45;
  }
  .day {
    display: flex;
    align-items: baseline;
    gap: 4px;
  }
  .wd {
    font-size: 12px;
    font-weight: 700;
    color: var(--ink2);
  }
</style>
